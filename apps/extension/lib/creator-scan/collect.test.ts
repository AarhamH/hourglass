import { defaultMetaSelectors as cfg } from "@hourglass/schema";
import { beforeEach, describe, expect, it } from "vitest";
import { loadFixture } from "../../test/load-fixture";
import { collectCreatorScan } from "./collect";

const pageUrl = "https://www.facebook.com/ads/library/?view_all_page_id=42";

beforeEach(() => {
  loadFixture("ad-library.html");
});

describe("collectCreatorScan", () => {
  it("captures each public card's ID, start date and partner", () => {
    expect(collectCreatorScan(document, cfg, pageUrl)).toEqual({
      pageUrl,
      ads: [
        { adId: "1001", startedRunning: "2026-03-03", partnerHandle: "alice", isPartnership: true },
        { adId: "1002", startedRunning: "2026-01-12", partnerHandle: null, isPartnership: false },
        { adId: "1003", startedRunning: "2026-02-20", partnerHandle: null, isPartnership: true },
        { adId: "1004", startedRunning: "2026-04-01", partnerHandle: null, isPartnership: false },
      ],
    });
  });

  it("works without a partner-handle selector in an older cached config", () => {
    const { partnerHandle: _omit, ...adLibrary } = cfg.adLibrary;
    const ads = collectCreatorScan(document, { ...cfg, adLibrary }, pageUrl).ads;
    expect(ads[0]).toMatchObject({ adId: "1001", partnerHandle: null, isPartnership: true });
  });
});
