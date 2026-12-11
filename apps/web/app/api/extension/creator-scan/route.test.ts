import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentOrg = vi.fn();
const runCreatorScan = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/env/public", () => ({ appUrl: () => "http://app.test" }));
vi.mock("@/lib/auth/current-org", () => ({ getCurrentOrg: (...a: unknown[]) => getCurrentOrg(...a) }));
vi.mock("@/lib/data/creator-scan", () => ({ runCreatorScan: (...a: unknown[]) => runCreatorScan(...a) }));

import { POST } from "./route";

const req = (body: unknown) =>
  new Request("http://x/api/extension/creator-scan", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const valid = {
  pageUrl: "https://www.facebook.com/ads/library/?view_all_page_id=42",
  ads: [{ adId: "1", startedRunning: null, partnerHandle: null, isPartnership: false }],
};
const summary = { total: 1, claimable: 0, no_rights: 0, expiring: 0, covered: 0, not_creator: 1 };

beforeEach(() => {
  getCurrentOrg.mockReset().mockResolvedValue({ userId: "u", orgId: "o", orgName: "Acme", email: "a@b.c" });
  runCreatorScan.mockReset().mockResolvedValue({ id: "scan-1", summary });
});

describe("POST /api/extension/creator-scan", () => {
  it("returns 401 when signed out", async () => {
    getCurrentOrg.mockRejectedValue(new Error("Not authenticated"));
    expect((await POST(req(valid))).status).toBe(401);
    expect(runCreatorScan).not.toHaveBeenCalled();
  });

  it("returns 400 for bad JSON or a non-Ad-Library page", async () => {
    expect((await POST(req("{nope"))).status).toBe(400);
    expect((await POST(req({ ...valid, pageUrl: "https://example.com/" }))).status).toBe(400);
  });

  it("runs the scan for the caller's org and links to the report", async () => {
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ scanId: "scan-1", reportUrl: "http://app.test/scans/scan-1", summary });
    expect(runCreatorScan.mock.calls[0]?.[0]).toMatchObject({ orgId: "o" });
  });
});
