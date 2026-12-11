import { describe, expect, it, vi } from "vitest";
import { CREATOR_SCAN_PATH, appUrl } from "../config";
import { postCreatorScan } from "./client";

const payload = { pageUrl: "https://www.facebook.com/ads/library/?id=1", ads: [] };
const summary = { total: 2, claimable: 1, no_rights: 0, expiring: 0, covered: 1, not_creator: 0 };
const respond = (status: number, body: unknown) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

describe("postCreatorScan", () => {
  it("posts the payload with credentials and returns the report link", async () => {
    const fetchImpl = respond(200, { scanId: "s1", reportUrl: "http://app.test/scans/s1", summary });
    expect(await postCreatorScan(payload, fetchImpl)).toEqual({
      ok: true,
      reportUrl: "http://app.test/scans/s1",
      summary,
    });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(appUrl(CREATOR_SCAN_PATH));
    expect(init).toMatchObject({ method: "POST", credentials: "include", body: JSON.stringify(payload) });
  });

  it("maps 401, other errors, bad bodies and thrown fetches", async () => {
    expect(await postCreatorScan(payload, respond(401, {}))).toEqual({ ok: false, reason: "unauthenticated" });
    expect(await postCreatorScan(payload, respond(500, {}))).toEqual({ ok: false, reason: "network" });
    expect(await postCreatorScan(payload, respond(200, { nope: 1 }))).toEqual({ ok: false, reason: "network" });
    const boom = vi.fn<typeof fetch>(async () => {
      throw new Error("offline");
    });
    expect(await postCreatorScan(payload, boom)).toEqual({ ok: false, reason: "network" });
  });
});
