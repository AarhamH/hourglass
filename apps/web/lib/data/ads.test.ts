import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadAds } from "./ads";

function session(supabase: unknown): Session {
  return { supabase, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" } as Session;
}

const ad = (id: string) => ({
  id,
  ad_id: `${id}00000`,
  creative_id: null,
  partnership_handle: null,
  name: null,
  status: "unlinked",
});

describe("loadAds", () => {
  it("counts links per ad and scopes every query to the org", async () => {
    const db = fakeSupabase({
      ads: [{ data: [ad("a1"), ad("a2")], error: null }],
      ad_asset_links: [
        {
          data: [
            { id: "l1", ad_id: "a1" },
            { id: "l2", ad_id: "a1" },
          ],
          error: null,
        },
      ],
    });
    const ads = await loadAds(session(db));
    expect(ads.map((a) => [a.id, a.linkCount])).toEqual([
      ["a1", 2],
      ["a2", 0],
    ]);
    for (const call of db.calls) expect(call.ops).toContainEqual(["eq", ["org_id", "o1"]]);
    expect(db.calls[0]?.ops).toContainEqual(["order", ["created_at", { ascending: false }]]);
  });

  it("throws on a query error", async () => {
    const db = fakeSupabase({ ads: [{ data: null, error: { message: "boom" } }] });
    await expect(loadAds(session(db))).rejects.toThrow("Failed to load ads: boom");
  });
});
