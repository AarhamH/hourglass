import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadOrgPlan } from "./plan";

const load = (data: unknown) => {
  const db = fakeSupabase({ subscriptions: [{ data, error: null }] });
  return { db, promise: loadOrgPlan({ supabase: db, orgId: "o1" } as unknown as Session) };
};
const sub = (status: string) => ({
  plan: "growth",
  status,
  stripe_customer_id: "cus_1",
  current_period_end: "2027-01-01T00:00:00Z",
});

describe("loadOrgPlan", () => {
  it("is free with no row", async () => {
    const { db, promise } = load(null);
    expect(await promise).toEqual({ plan: "free", customerId: null, status: null, currentPeriodEnd: null });
    expect(db.calls[0]?.ops).toContainEqual(["eq", ["org_id", "o1"]]);
  });
  it("is free for a canceled row but keeps the customer", async () => {
    const { promise } = load(sub("canceled"));
    expect(await promise).toMatchObject({ plan: "free", customerId: "cus_1", status: "canceled" });
  });
  it("returns the paid plan when active", async () => {
    const { promise } = load(sub("active"));
    expect(await promise).toEqual({
      plan: "growth",
      customerId: "cus_1",
      status: "active",
      currentPeriodEnd: "2027-01-01T00:00:00Z",
    });
  });
});
