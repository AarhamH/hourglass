import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadExtensionStatuses } from "./extension-status";

function session(supabase: unknown): Session {
  return { supabase, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" } as Session;
}

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.test"));
afterEach(() => vi.unstubAllEnvs());

describe("loadExtensionStatuses", () => {
  it("returns {} without querying for no ids", async () => {
    const db = fakeSupabase({});
    expect(await loadExtensionStatuses(session(db), [], "2026-06-01")).toEqual({});
    expect(db.calls).toHaveLength(0);
  });

  it("computes statuses and omits untracked ids with one ads query", async () => {
    const db = fakeSupabase({
      ads: [
        {
          data: [
            { id: "a1", ad_id: "111", status: "active" },
            { id: "a2", ad_id: "222", status: "active" },
            { id: "a3", ad_id: "333", status: "active" },
            { id: "a4", ad_id: "444", status: "active" },
          ],
          error: null,
        },
      ],
      ad_asset_links: [
        {
          data: [
            { ad_id: "a1", asset_id: "s1" },
            { ad_id: "a2", asset_id: "s2" },
            { ad_id: "a4", asset_id: "s3" },
          ],
          error: null,
        },
      ],
      rights_terms: [
        {
          data: [
            { asset_id: "s1", end_date: "2027-01-01" },
            { asset_id: "s2", end_date: "2026-05-01" },
            { asset_id: "s3", end_date: "2026-06-10" },
          ],
          error: null,
        },
      ],
    });
    const out = await loadExtensionStatuses(session(db), ["111", "222", "333", "444", "999"], "2026-06-01");
    expect(out["111"]).toEqual({ status: "ok", endDate: "2027-01-01", adUrl: "https://app.test/ads/a1" });
    expect(out["222"]?.status).toBe("expired_running");
    expect(out["222"]?.endDate).toBe("2026-05-01");
    expect(out["333"]?.endDate).toBeNull();
    expect(out["333"]?.status).not.toBe("ok");
    expect(out["444"]?.status).toBe("expiring");
    expect(out["999"]).toBeUndefined();
    expect(db.calls.filter((c) => c.table === "ads")).toHaveLength(1);
  });
});
