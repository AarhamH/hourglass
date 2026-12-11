import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeSupabase } from "@/test/fake-supabase";

let db: FakeSupabase;

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({
  getSession: async () => ({ supabase: db, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" }),
}));

import { saveDefaultFees, saveTermFees } from "./actions";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const GROWTH = { plan: "growth", status: "active", stripe_customer_id: "cus_1", current_period_end: null };
const INITIAL = { ok: false };

describe("exposure actions", () => {
  beforeEach(() => {
    db = fakeSupabase({
      subscriptions: [{ data: GROWTH, error: null }],
      orgs: [{ data: null, error: null }],
      rights_terms: [{ data: null, error: null }],
    });
  });

  it("saveDefaultFees updates the org's defaults", async () => {
    expect(await saveDefaultFees(INITIAL, form({ baseFee: "$2,000", monthlyRate: "25" }))).toEqual({ ok: true });
    const call = db.calls.find((c) => c.table === "orgs");
    expect(call?.ops).toContainEqual([
      "update",
      [{ default_base_fee_cents: 200_000, default_monthly_rate_percent: 25 }],
    ]);
    expect(call?.ops).toContainEqual(["eq", ["id", "o1"]]);
  });

  it("rejects invalid input without touching the database", async () => {
    expect(await saveDefaultFees(INITIAL, form({ baseFee: "lots", monthlyRate: "25" }))).toMatchObject({ ok: false });
    expect(db.calls).toEqual([]);
  });

  it("saveTermFees updates one term, scoped to the org", async () => {
    const result = await saveTermFees(INITIAL, form({ termId: "t1", baseFee: "800", monthlyRate: "40" }));
    expect(result).toEqual({ ok: true });
    const call = db.calls.find((c) => c.table === "rights_terms");
    expect(call?.ops).toContainEqual(["update", [{ base_fee_cents: 80_000, monthly_rate_percent: 40 }]]);
    expect(call?.ops).toContainEqual(["eq", ["org_id", "o1"]]);
    expect(call?.ops).toContainEqual(["eq", ["id", "t1"]]);
  });

  it("saveTermFees is refused on the free plan", async () => {
    db = fakeSupabase({ subscriptions: [{ data: null, error: null }] });
    const result = await saveTermFees(INITIAL, form({ termId: "t1", baseFee: "800", monthlyRate: "40" }));
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("paid") });
    expect(db.calls.some((c) => c.table === "rights_terms")).toBe(false);
  });
});
