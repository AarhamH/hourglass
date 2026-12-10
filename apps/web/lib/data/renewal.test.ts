import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadRenewalContext } from "./renewal";

function session(supabase: unknown): Session {
  return { supabase, orgId: "o1", userId: "u1", orgName: "Acme", email: "a@b.c" } as Session;
}

const term = {
  id: "t1",
  contract_id: "k1",
  asset_id: "s1",
  usage_type: "paid",
  channels: ["tiktok"],
  start_date: "2026-01-01",
  end_date: "2026-04-01",
  fee_basis: "flat",
};

describe("loadRenewalContext", () => {
  it("returns null for an unconfirmed or foreign term", async () => {
    const db = fakeSupabase({ rights_terms: [{ data: null, error: null }] });
    expect(await loadRenewalContext(session(db), "t1")).toBeNull();
    const ops = db.calls[0]?.ops;
    expect(ops).toContainEqual(["eq", ["org_id", "o1"]]);
    expect(ops).toContainEqual(["not", ["confirmed_at", "is", null]]);
  });

  it("joins asset, creator and org", async () => {
    const db = fakeSupabase({
      rights_terms: [{ data: term, error: null }],
      assets: [{ data: { name: "Reel", creator_id: "c1" }, error: null }],
      creators: [{ data: { name: "Jane", handle: "@jane", email: "j@x.com" }, error: null }],
    });
    expect(await loadRenewalContext(session(db), "t1")).toMatchObject({
      termId: "t1",
      assetName: "Reel",
      creatorName: "Jane",
      creatorEmail: "j@x.com",
      orgName: "Acme",
      usageType: "paid",
      endDate: "2026-04-01",
    });
  });

  it("falls back to the contract's creator", async () => {
    const db = fakeSupabase({
      rights_terms: [{ data: term, error: null }],
      assets: [{ data: { name: "Reel", creator_id: null }, error: null }],
      contracts: [{ data: { creator_id: "c2" }, error: null }],
      creators: [{ data: { name: "Sam", handle: null, email: null }, error: null }],
    });
    const ctx = await loadRenewalContext(session(db), "t1");
    expect(ctx?.creatorName).toBe("Sam");
    expect(ctx?.creatorEmail).toBeNull();
  });
});
