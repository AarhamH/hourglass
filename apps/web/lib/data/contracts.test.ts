import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadContractReview } from "./contracts";

function session(supabase: unknown): Session {
  return { supabase, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" } as Session;
}

const term = (id: string, confirmed_by: string | null) => ({
  id,
  contract_id: "c1",
  asset_id: null,
  usage_type: "paid",
  channels: [],
  start_date: null,
  end_date: null,
  exclusivity: false,
  exclusivity_scope: null,
  fee_basis: null,
  source_quote: "q",
  source_page: 1,
  confirmed_by,
  confirmed_at: null,
});

const C1 = "11111111-1111-4111-8111-111111111111";

describe("loadContractReview", () => {
  it("returns null for a contract outside the org", async () => {
    const db = fakeSupabase({ contracts: [{ data: null, error: null }] });
    expect(await loadContractReview(session(db), C1)).toBeNull();
  });

  it("returns null for a malformed id without querying", async () => {
    const db = fakeSupabase({});
    expect(await loadContractReview(session(db), "not-a-uuid")).toBeNull();
    expect(db.calls).toHaveLength(0);
  });

  it("joins creator, assets and confirmer emails, scoped to the org", async () => {
    const db = fakeSupabase({
      contracts: [
        { data: { id: C1, file_name: "a.pdf", creator_id: "cr1", extraction_status: "confirmed" }, error: null },
      ],
      creators: [{ data: { name: "Maya", handle: "@maya" }, error: null }],
      assets: [{ data: [{ id: "a1", name: "Video" }], error: null }],
      rights_terms: [{ data: [term("t1", "u1"), term("t2", null)], error: null }],
      members: [{ data: [{ user_id: "u1", email: "u1@x.com" }], error: null }],
    });
    const review = await loadContractReview(session(db), C1);
    expect(review).toMatchObject({
      contract: { id: C1, file_name: "a.pdf", extraction_status: "confirmed" },
      creator: { name: "Maya", handle: "@maya" },
      assets: [{ id: "a1", name: "Video" }],
      unconfirmedCount: 1,
    });
    expect(review?.terms.map((t) => t.confirmedByEmail)).toEqual(["u1@x.com", null]);
    for (const call of db.calls) {
      expect(call.ops).toContainEqual(["eq", ["org_id", "o1"]]);
    }
  });

  it("surfaces query errors instead of rendering partial data", async () => {
    const db = fakeSupabase({
      contracts: [{ data: { id: C1, file_name: "a.pdf", creator_id: null }, error: null }],
      rights_terms: [{ data: null, error: { message: "boom" } }],
    });
    await expect(loadContractReview(session(db), C1)).rejects.toThrow("boom");
  });
});
