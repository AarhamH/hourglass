import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadAdDetail } from "./ad-detail";

function session(supabase: unknown): Session {
  return { supabase, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" } as Session;
}

const ad = { id: "a1", ad_id: "12345", creative_id: null, partnership_handle: "jane", name: "Hook", status: "active" };

describe("loadAdDetail", () => {
  it("returns null when the ad is missing", async () => {
    const db = fakeSupabase({ ads: [{ data: null, error: null }] });
    expect(await loadAdDetail(session(db), "nope", "2026-06-01")).toBeNull();
    expect(db.calls[0]?.ops).toContainEqual(["eq", ["org_id", "o1"]]);
  });

  it("joins links to assets, creators and confirmed term end dates", async () => {
    const db = fakeSupabase({
      ads: [{ data: ad, error: null }],
      ad_asset_links: [{ data: [{ asset_id: "s1", match_method: "handle", confidence: 0.9 }], error: null }],
      assets: [
        {
          data: [
            { id: "s1", name: "Reel", creator_id: "c1" },
            { id: "s2", name: "Photo", creator_id: null },
          ],
          error: null,
        },
      ],
      rights_terms: [{ data: [{ asset_id: "s1", end_date: "2026-05-01" }], error: null }],
      creators: [{ data: [{ id: "c1", name: "Jane" }], error: null }],
    });
    const detail = await loadAdDetail(session(db), "a1", "2026-06-01");
    expect(detail?.links).toEqual([
      {
        assetId: "s1",
        assetName: "Reel",
        creatorName: "Jane",
        method: "handle",
        confidence: 0.9,
        termEnd: "2026-05-01",
        status: "expired",
      },
    ]);
    expect(detail?.rightsStatus).toBe("expired_running");
    expect(detail?.assets.map((a) => a.id)).toEqual(["s1", "s2"]);
  });

  it("throws on a query error", async () => {
    const db = fakeSupabase({ ads: [{ data: null, error: { message: "boom" } }] });
    await expect(loadAdDetail(session(db), "a1", "2026-06-01")).rejects.toThrow("Failed to load ad: boom");
  });
});
