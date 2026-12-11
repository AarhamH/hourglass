import { defaultMetaSelectors as cfg } from "@hourglass/schema";
import { describe, expect, it } from "vitest";
import { loadFixture } from "../../test/load-fixture";
import { detectPage, scanAdLibrary, scanAdsManager } from "./scan";

describe("scan", () => {
  it("scans the ad library fixture", () => {
    const ads = scanAdLibrary(loadFixture("ad-library.html"), cfg);
    expect(ads.map((a) => a.adId)).toEqual(["1001", "1002", "1003", "1004"]);
    expect(ads.map((a) => a.isPartnership)).toEqual([true, false, true, false]);
    expect(ads[0]?.startedRunningText).toBe("3 Mar 2026");
    expect(ads[1]?.startedRunningText).toBe("12 Jan 2026");
  });
  it("scans the ads manager fixture", () => {
    const rows = scanAdsManager(loadFixture("ads-manager.html"), cfg);
    expect(rows.map((r) => r.adId)).toEqual(["2001", "2002", "2003", "2004"]);
  });
  it("detects pages", () => {
    expect(detectPage({ hostname: "www.facebook.com", pathname: "/ads/library/" })).toBe("adLibrary");
    expect(detectPage({ hostname: "adsmanager.facebook.com", pathname: "/x" })).toBe("adsManager");
    expect(detectPage({ hostname: "example.com", pathname: "/" })).toBeNull();
  });
});
