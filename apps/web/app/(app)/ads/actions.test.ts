import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeSupabase } from "@/test/fake-supabase";

let db: FakeSupabase;
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));
vi.mock("@/lib/session", () => ({
  getSession: async () => ({ supabase: db, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" }),
}));

import { autoLinkByHandle, pasteAds } from "./actions";

const PREV = { ok: false, saved: 0, errors: [] };
function form(text: string): FormData {
  const f = new FormData();
  f.set("ads", text);
  return f;
}

describe("pasteAds", () => {
  beforeEach(() => {
    db = fakeSupabase({ ads: [{ data: null, error: null }] });
    revalidatePath.mockReset();
  });

  it("upserts good lines scoped to the org and reports bad ones", async () => {
    const state = await pasteAds(PREV, form("123456789, 987654321, @Jane.Doe, Summer hook\nbad"));
    expect(state).toEqual({ ok: true, saved: 1, errors: [{ line: 2, message: "Ad ID must be 5 to 25 digits." }] });
    const [op, args] = db.calls[0]?.ops[0] ?? [];
    expect(op).toBe("upsert");
    expect(args).toEqual([
      [
        {
          org_id: "o1",
          ad_id: "123456789",
          creative_id: "987654321",
          partnership_handle: "jane.doe",
          name: "Summer hook",
          created_by: "u1",
        },
      ],
      { onConflict: "org_id,ad_id", ignoreDuplicates: false },
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/ads");
  });

  it("returns an error state without touching the db when nothing is valid", async () => {
    const state = await pasteAds(PREV, form("nope"));
    expect(state.ok).toBe(false);
    expect(state.errors).toHaveLength(1);
    expect(db.calls).toHaveLength(0);
  });

  it("returns an error state when the upsert fails", async () => {
    db = fakeSupabase({ ads: [{ data: null, error: { message: "rls" } }] });
    const state = await pasteAds(PREV, form("12345"));
    expect(state).toMatchObject({ ok: false, message: "Could not save ads." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("autoLinkByHandle", () => {
  const seed = (extra: Record<string, { data: unknown; error: null }[]> = {}) =>
    fakeSupabase({
      ads: [{ data: [{ id: "a1", partnership_handle: "@Jane.Doe" }], error: null }],
      assets: [{ data: [{ id: "s1", creator_id: "c1" }], error: null }],
      creators: [{ data: [{ id: "c1", handle: "jane.doe" }], error: null }],
      ...extra,
    });

  it("upserts planned links ignoring duplicates, audits and reports the count", async () => {
    db = seed();
    const state = await autoLinkByHandle({ ok: false }, new FormData());
    expect(state).toEqual({ ok: true, message: "Linked 1 ad" });
    const call = db.calls.find((c) => c.ops.some(([o]) => o === "upsert"));
    expect(call?.ops.find(([o]) => o === "upsert")?.[1]).toEqual([
      [{ org_id: "o1", ad_id: "a1", asset_id: "s1", match_method: "handle", confidence: 0.9, linked_by: "u1" }],
      { onConflict: "ad_id,asset_id", ignoreDuplicates: true },
    ]);
    expect(db.calls.some((c) => c.table === "audit_log")).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/ads");
  });

  it("creates nothing when the links already exist", async () => {
    db = seed({ ad_asset_links: [{ data: [{ ad_id: "a1", asset_id: "s1" }], error: null }] });
    const state = await autoLinkByHandle({ ok: false }, new FormData());
    expect(state).toEqual({ ok: true, message: "Linked 0 ads" });
    expect(db.calls.some((c) => c.ops.some(([o]) => o === "upsert"))).toBe(false);
  });
});
