import { describe, expect, test } from "vitest";
import { adLibraryUrl, judgeScannedAds, latestRights, type LedgerRights, type ScannedAd } from "./index.ts";

const today = "2026-06-01";

const ad = (over: Partial<ScannedAd> & Pick<ScannedAd, "adId">): ScannedAd => ({
  startedRunning: "2026-01-01",
  partnerHandle: null,
  isPartnership: false,
  ...over,
});

function run(ads: ScannedAd[], byAdId: [string, LedgerRights][] = [], byHandle: [string, LedgerRights][] = []) {
  return judgeScannedAds({ ads, byAdId: new Map(byAdId), byHandle: new Map(byHandle), today });
}

describe("latestRights", () => {
  test("none, open-ended, or the latest end date", () => {
    expect(latestRights([])).toEqual({ kind: "none" });
    expect(latestRights(["2026-01-01", null])).toEqual({ kind: "open" });
    expect(latestRights(["2026-01-01", "2026-03-01"])).toEqual({ kind: "ends", endDate: "2026-03-01" });
  });
});

describe("judgeScannedAds", () => {
  test("a tracked ad past its rights is claimable, with days past end and days running", () => {
    const { findings, summary } = run([ad({ adId: "1" })], [["1", { kind: "ends", endDate: "2026-05-02" }]]);
    expect(findings[0]).toMatchObject({
      verdict: "claimable",
      matchedBy: "ad",
      rightsEndDate: "2026-05-02",
      daysPastEnd: 30,
      daysRunning: 152,
    });
    expect(summary).toMatchObject({ total: 1, claimable: 1 });
  });

  test("an untracked partnership ad is judged by the creator's handle", () => {
    const { findings } = run(
      [ad({ adId: "2", partnerHandle: "@Jane.Doe", isPartnership: true })],
      [],
      [["jane.doe", { kind: "ends", endDate: "2026-06-10" }]],
    );
    expect(findings[0]).toMatchObject({ verdict: "expiring", matchedBy: "handle" });
  });

  test("a partnership with no creator on file has no rights", () => {
    expect(run([ad({ adId: "3", partnerHandle: "stranger", isPartnership: true })]).findings[0]).toMatchObject({
      verdict: "no_rights",
      matchedBy: null,
    });
  });

  test("open-ended rights are covered; brand-only ads are out of scope", () => {
    const { findings } = run([ad({ adId: "4" }), ad({ adId: "5" })], [["4", { kind: "open" }]]);
    expect(findings.map((f) => [f.adId, f.verdict])).toEqual([
      ["4", "covered"],
      ["5", "not_creator"],
    ]);
  });

  test("orders worst first and drops duplicate cards", () => {
    const { findings, summary } = run(
      [
        ad({ adId: "a" }),
        ad({ adId: "b", isPartnership: true }),
        ad({ adId: "c" }),
        ad({ adId: "d" }),
        ad({ adId: "c" }),
      ],
      [
        ["c", { kind: "ends", endDate: "2026-05-30" }],
        ["d", { kind: "ends", endDate: "2026-01-30" }],
      ],
    );
    expect(findings.map((f) => f.adId)).toEqual(["d", "c", "b", "a"]);
    expect(summary).toEqual({ total: 4, claimable: 2, no_rights: 1, expiring: 0, covered: 0, not_creator: 1 });
  });

  test("missing start dates leave days running unknown", () => {
    expect(run([ad({ adId: "x", startedRunning: null })]).findings[0]?.daysRunning).toBeNull();
  });
});

describe("adLibraryUrl", () => {
  test("links to the public Ad Library entry", () => {
    expect(adLibraryUrl("123")).toBe("https://www.facebook.com/ads/library/?id=123");
  });
});
