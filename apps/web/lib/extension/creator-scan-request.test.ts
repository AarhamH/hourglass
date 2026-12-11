import { describe, expect, it } from "vitest";
import { MAX_SCANNED_ADS, parseCreatorScanRequest } from "./creator-scan-request";

const ad = { adId: "123", startedRunning: "2026-01-01", partnerHandle: "jane", isPartnership: true };
const pageUrl = "https://www.facebook.com/ads/library/?view_all_page_id=42";

describe("parseCreatorScanRequest", () => {
  it("accepts an Ad Library page with scanned ads", () => {
    expect(parseCreatorScanRequest({ pageUrl, ads: [ad] })).toEqual({ ok: true, value: { pageUrl, ads: [ad] } });
  });

  it("rejects other sites, bad ids, bad dates and oversized batches", () => {
    for (const body of [
      { pageUrl: "https://evil.example/ads/library/", ads: [ad] },
      { pageUrl, ads: [{ ...ad, adId: "x1" }] },
      { pageUrl, ads: [{ ...ad, startedRunning: "Jan 1" }] },
      { pageUrl, ads: Array.from({ length: MAX_SCANNED_ADS + 1 }, () => ad) },
      "nope",
    ]) {
      expect(parseCreatorScanRequest(body)).toEqual({ ok: false });
    }
  });
});
