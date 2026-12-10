import { describe, expect, it } from "vitest";
import { fakeSupabase } from "@/test/fake-supabase";
import { checkAssetLimit, countOrgAssets } from "./limits";

describe("checkAssetLimit", () => {
  it("allows exactly reaching the limit", () => {
    expect(checkAssetLimit({ plan: "free", currentCount: 9, adding: 1 })).toEqual({ ok: true });
  });
  it("rejects going over with a message naming plan and limit", () => {
    expect(checkAssetLimit({ plan: "starter", currentCount: 49, adding: 2 })).toEqual({
      ok: false,
      message: "Your Starter plan tracks up to 50 assets. Upgrade in Settings to add more.",
    });
  });
  it("never blocks agency", () => {
    expect(checkAssetLimit({ plan: "agency", currentCount: 100000, adding: 500 })).toEqual({ ok: true });
  });
});

describe("countOrgAssets", () => {
  it("returns the exact count", async () => {
    const supabase = fakeSupabase({ assets: [{ data: null, error: null, count: 7 }] });
    expect(await countOrgAssets({ supabase, orgId: "o1" } as never)).toBe(7);
  });
});
