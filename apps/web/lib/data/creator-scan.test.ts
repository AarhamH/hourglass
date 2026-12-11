import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadCreatorScan, runCreatorScan } from "./creator-scan";

function session(supabase: unknown): Session {
  return { supabase, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" } as Session;
}

const today = "2026-06-01";
const pageUrl = "https://www.facebook.com/ads/library/?view_all_page_id=42";

function ledger() {
  return fakeSupabase({
    ads: [{ data: [{ id: "ad-uuid-1", ad_id: "111" }], error: null }],
    ad_asset_links: [{ data: [{ ad_id: "ad-uuid-1", asset_id: "s1" }], error: null }],
    rights_terms: [
      {
        data: [
          { contract_id: "c1", asset_id: "s1", end_date: "2026-05-02" },
          { contract_id: "c2", asset_id: null, end_date: "2026-12-31" },
        ],
        error: null,
      },
    ],
    assets: [
      {
        data: [
          { id: "s1", contract_id: "c1", creator_id: "cr1" },
          { id: "s2", contract_id: "c2", creator_id: null },
        ],
        error: null,
      },
    ],
    creators: [
      {
        data: [
          { id: "cr1", handle: "@jane" },
          { id: "cr2", handle: "bob" },
        ],
        error: null,
      },
    ],
    contracts: [
      {
        data: [
          { id: "c1", creator_id: "cr1" },
          { id: "c2", creator_id: "cr2" },
        ],
        error: null,
      },
    ],
    creator_scans: [{ data: { id: "scan-1" }, error: null }],
  });
}

const scanned = (adId: string, partnerHandle: string | null) => ({
  adId,
  startedRunning: "2026-01-01",
  partnerHandle,
  isPartnership: partnerHandle !== null,
});

describe("runCreatorScan", () => {
  it("judges tracked ads by link and untracked partnership ads by handle, then saves the evidence", async () => {
    const db = ledger();
    const result = await runCreatorScan(
      session(db),
      { pageUrl, ads: [scanned("111", null), scanned("222", "Bob"), scanned("333", "stranger"), scanned("444", null)] },
      today,
    );
    expect(result).toEqual({
      id: "scan-1",
      summary: { total: 4, claimable: 1, no_rights: 1, expiring: 0, covered: 1, not_creator: 1 },
    });
    const insert = db.calls.find((c) => c.table === "creator_scans")?.ops.find(([op]) => op === "insert");
    const row = insert?.[1][0] as { org_id: string; created_by: string; claimable_count: number; findings: unknown[] };
    expect(row).toMatchObject({ org_id: "o1", created_by: "u1", page_url: pageUrl, ad_count: 4, claimable_count: 1 });
    expect(row.findings[0]).toMatchObject({ adId: "111", verdict: "claimable", daysPastEnd: 30, matchedBy: "ad" });
    for (const call of db.calls.filter((c) => c.table !== "creator_scans")) {
      expect(call.ops).toContainEqual(["eq", ["org_id", "o1"]]);
    }
  });

  it("throws on a query error", async () => {
    const db = fakeSupabase({ assets: [{ data: null, error: { message: "boom" } }] });
    await expect(runCreatorScan(session(db), { pageUrl, ads: [] }, today)).rejects.toThrow(
      "Failed to run creator scan: boom",
    );
  });
});

describe("loadCreatorScan", () => {
  it("returns the saved scan with counts, skipping malformed findings", async () => {
    const db = fakeSupabase({
      creator_scans: [
        {
          data: {
            id: "scan-1",
            created_at: "2026-06-01T10:00:00Z",
            page_url: pageUrl,
            findings: [{ adId: "1", verdict: "claimable" }, { nope: true }],
          },
          error: null,
        },
      ],
    });
    const report = await loadCreatorScan(session(db), "scan-1");
    expect(report?.findings).toHaveLength(1);
    expect(report?.summary.claimable).toBe(1);
    expect(db.calls[0]?.ops).toContainEqual(["eq", ["org_id", "o1"]]);
  });

  it("returns null when missing", async () => {
    const db = fakeSupabase({ creator_scans: [{ data: null, error: null }] });
    expect(await loadCreatorScan(session(db), "x")).toBeNull();
  });
});
