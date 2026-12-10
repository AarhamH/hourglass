import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeSupabase } from "@/test/fake-supabase";

let db: FakeSupabase;
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));
vi.mock("@/lib/session", () => ({
  getSession: async () => ({ supabase: db, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" }),
}));

import { linkAsset, setAdStatus, unlinkAsset } from "./actions";

const AD = "11111111-1111-4111-8111-111111111111";
const ASSET = "22222222-2222-4222-8222-222222222222";

function form(fields: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

function auditInsert() {
  const call = db.calls.find((c) => c.table === "audit_log");
  return call?.ops.find(([op]) => op === "insert")?.[1][0];
}

beforeEach(() => {
  db = fakeSupabase({});
  revalidatePath.mockReset();
});

describe("linkAsset", () => {
  it("stores the method with confidence 1, audits and revalidates", async () => {
    await linkAsset(form({ adId: AD, assetId: ASSET, method: "creative_id" }));
    const upsert = db.calls[0]?.ops.find(([op]) => op === "upsert");
    expect(upsert?.[1][0]).toEqual({
      org_id: "o1",
      ad_id: AD,
      asset_id: ASSET,
      match_method: "creative_id",
      confidence: 1,
      linked_by: "u1",
    });
    expect(auditInsert()).toMatchObject({ org_id: "o1", action: "ad.asset_linked", entity_type: "ad", entity_id: AD });
    expect(revalidatePath).toHaveBeenCalledWith("/ads");
    expect(revalidatePath).toHaveBeenCalledWith(`/ads/${AD}`);
  });

  it("rejects bad input without touching the db", async () => {
    await expect(linkAsset(form({ adId: AD, assetId: ASSET, method: "handle" }))).rejects.toThrow("Invalid method");
    await expect(linkAsset(form({ adId: "x", assetId: ASSET, method: "manual" }))).rejects.toThrow("Invalid adId");
    expect(db.calls).toHaveLength(0);
  });
});

describe("unlinkAsset", () => {
  it("deletes the org-scoped link and audits", async () => {
    await unlinkAsset(form({ adId: AD, assetId: ASSET }));
    const ops = db.calls[0]?.ops ?? [];
    expect(ops.map(([op]) => op)).toContain("delete");
    expect(ops).toContainEqual(["eq", ["org_id", "o1"]]);
    expect(ops).toContainEqual(["eq", ["asset_id", ASSET]]);
    expect(auditInsert()).toMatchObject({ action: "ad.asset_unlinked", entity_id: AD });
    expect(revalidatePath).toHaveBeenCalledWith(`/ads/${AD}`);
  });

  it("throws when the delete fails", async () => {
    db = fakeSupabase({ ad_asset_links: [{ data: null, error: { message: "rls" } }] });
    await expect(unlinkAsset(form({ adId: AD, assetId: ASSET }))).rejects.toThrow("Failed to unlink asset: rls");
  });
});

describe("setAdStatus", () => {
  it("updates the status scoped by org and audits", async () => {
    await setAdStatus(form({ adId: AD, status: "paused" }));
    const ops = db.calls[0]?.ops ?? [];
    expect(ops).toContainEqual(["update", [{ status: "paused" }]]);
    expect(ops).toContainEqual(["eq", ["org_id", "o1"]]);
    expect(auditInsert()).toMatchObject({ action: "ad.status_changed", after: { status: "paused" } });
  });

  it("rejects an unknown status", async () => {
    await expect(setAdStatus(form({ adId: AD, status: "gone" }))).rejects.toThrow("Invalid status");
    expect(db.calls).toHaveLength(0);
  });
});
