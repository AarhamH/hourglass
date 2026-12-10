import { describe, expect, it } from "vitest";
import type { BillingEvent } from "./types";
import { applyBillingEvent, type SubscriptionPatch, type SubscriptionRow, type SubscriptionStore } from "./webhook";

function memoryStore(customers: Record<string, string> = {}) {
  const rows = new Map<string, SubscriptionRow>();
  const store: SubscriptionStore = {
    async upsertByOrg(row) {
      rows.set(row.org_id, row);
    },
    async updateBySubscriptionId(id, patch: SubscriptionPatch) {
      for (const [org, row] of rows) {
        if (row.stripe_subscription_id === id) rows.set(org, { ...row, ...patch });
      }
    },
    async findOrgByCustomer(customerId) {
      return customers[customerId] ?? null;
    },
  };
  return { store, rows };
}

const upsert = (over: Partial<Extract<BillingEvent, { type: "subscription_upserted" }>> = {}): BillingEvent => ({
  type: "subscription_upserted",
  orgId: "org_1",
  customerId: "cus_1",
  subscriptionId: "sub_1",
  plan: "starter",
  status: "active",
  currentPeriodEnd: "2027-01-01T00:00:00.000Z",
  ...over,
});

describe("applyBillingEvent", () => {
  it("creates a subscription row", async () => {
    const { store, rows } = memoryStore();
    await applyBillingEvent(store, upsert());
    expect(rows.get("org_1")).toMatchObject({ plan: "starter", status: "active", stripe_customer_id: "cus_1" });
  });

  it("updates the plan on a plan change", async () => {
    const { store, rows } = memoryStore();
    await applyBillingEvent(store, upsert());
    await applyBillingEvent(store, upsert({ plan: "agency" }));
    expect(rows.size).toBe(1);
    expect(rows.get("org_1")?.plan).toBe("agency");
  });

  it("marks the subscription canceled on delete", async () => {
    const { store, rows } = memoryStore();
    await applyBillingEvent(store, upsert());
    await applyBillingEvent(store, { type: "subscription_deleted", subscriptionId: "sub_1" });
    expect(rows.get("org_1")?.status).toBe("canceled");
  });

  it("resolves the org from the customer id", async () => {
    const { store, rows } = memoryStore({ cus_1: "org_7" });
    await applyBillingEvent(store, upsert({ orgId: null }));
    expect(rows.get("org_7")).toMatchObject({ stripe_subscription_id: "sub_1" });
  });

  it("throws when the org cannot be resolved", async () => {
    const { store } = memoryStore();
    await expect(applyBillingEvent(store, upsert({ orgId: null }))).rejects.toThrow(/No org/);
  });

  it("only refreshes status when the plan is unknown", async () => {
    const { store, rows } = memoryStore();
    await applyBillingEvent(store, upsert());
    await applyBillingEvent(store, upsert({ plan: null, status: "past_due", currentPeriodEnd: null }));
    expect(rows.get("org_1")).toMatchObject({ plan: "starter", status: "past_due" });
  });

  it("ignores ignored events", async () => {
    const { store, rows } = memoryStore();
    await applyBillingEvent(store, { type: "ignored" });
    expect(rows.size).toBe(0);
  });
});
