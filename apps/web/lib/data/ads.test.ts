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
  status: "active",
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
    const ads = await loadAds(session(db), "2026-06-01");
    expect(ads.map((a) => [a.id, a.linkCount])).toEqual([
      ["a1", 2],
      ["a2", 0],
    ]);
    for (const call of db.calls) expect(call.ops).toContainEqual(["eq", ["org_id", "o1"]]);
    expect(db.calls[0]?.ops).toContainEqual(["order", ["created_at", { ascending: false }]]);
  });

  it("flags active ads on lapsed terms as expired and running, paused ones as expired", async () => {
    const run = async (status: string) => {
      const db = fakeSupabase({
        ads: [{ data: [{ ...ad("a1"), status }, ad("a2")], error: null }],
        ad_asset_links: [{ data: [{ id: "l1", ad_id: "a1", asset_id: "s1" }], error: null }],
        rights_terms: [{ data: [{ asset_id: "s1", end_date: "2026-05-01" }], error: null }],
      });
      return (await loadAds(session(db), "2026-06-01")).map((a) => a.rightsStatus);
    };
    expect(await run("active")).toEqual(["expired_running", "unlinked"]);
    expect(await run("paused")).toEqual(["expired", "unlinked"]);
  });

  it("throws on a query error", async () => {
    const db = fakeSupabase({ ads: [{ data: null, error: { message: "boom" } }] });
    await expect(loadAds(session(db), "2026-06-01")).rejects.toThrow("Failed to load ads: boom");
  });
});
