import { describe, expect, it } from "vitest";
import { DEFAULT_BASE_FEE_CENTS } from "@hourglass/core";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadExposure } from "./exposure";

function session(supabase: unknown): Session {
  return { supabase, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" } as Session;
}

const today = "2026-06-01";

function db(overrides: Record<string, { data: unknown; error: { message: string } | null }[]> = {}) {
  return fakeSupabase({
    orgs: [{ data: { default_base_fee_cents: 100_000, default_monthly_rate_percent: "30.00" }, error: null }],
    ads: [{ data: [{ id: "a1", ad_id: "123", name: null, status: "active" }], error: null }],
    ad_asset_links: [{ data: [{ ad_id: "a1", asset_id: "s1" }], error: null }],
    rights_terms: [
      {
        data: [
          {
            id: "t1",
            contract_id: "c1",
            asset_id: null,
            end_date: "2026-05-02",
            base_fee_cents: null,
            monthly_rate_percent: null,
          },
        ],
        error: null,
      },
    ],
    assets: [
      {
        data: [
          { id: "s1", name: "Unboxing", contract_id: "c1", creator_id: null },
          { id: "s2", name: "Unused cut", contract_id: "c1", creator_id: null },
        ],
        error: null,
      },
    ],
    creators: [{ data: [{ id: "cr1", name: "Jane" }], error: null }],
    contracts: [{ data: [{ id: "c1", creator_id: "cr1" }], error: null }],
    ...overrides,
  });
}

describe("loadExposure", () => {
  it("applies contract-wide terms to running assets, using org defaults and labels", async () => {
    const fake = db();
    const view = await loadExposure(session(fake), today);
    expect(view.defaults).toEqual({ baseFeeCents: 100_000, monthlyRatePercent: 30 });
    expect(view.items).toEqual([
      expect.objectContaining({
        termId: "t1",
        assetId: "s1",
        assetName: "Unboxing",
        creatorName: "Jane",
        ads: [{ id: "a1", label: "Ad 123" }],
        accruedCents: 30_000,
        estimated: true,
      }),
    ]);
    expect(view.totalCents).toBe(30_000);
    for (const call of fake.calls) {
      const scope = call.table === "orgs" ? ["id", "o1"] : ["org_id", "o1"];
      expect(call.ops).toContainEqual(["eq", scope]);
    }
    expect(fake.calls.find((c) => c.table === "rights_terms")?.ops).toContainEqual([
      "not",
      ["confirmed_at", "is", null],
    ]);
  });

  it("falls back to the built-in defaults without an org row", async () => {
    const view = await loadExposure(session(db({ orgs: [{ data: null, error: null }] })), today);
    expect(view.defaults.baseFeeCents).toBe(DEFAULT_BASE_FEE_CENTS);
  });

  it("throws on a query error", async () => {
    const fake = db({ ads: [{ data: null, error: { message: "boom" } }] });
    await expect(loadExposure(session(fake), today)).rejects.toThrow("Failed to load exposure: boom");
  });
});
