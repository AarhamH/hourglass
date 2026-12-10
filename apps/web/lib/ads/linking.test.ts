import { describe, expect, it } from "vitest";
import { assetEndDates, manualLinkRow, planHandleLinks } from "./linking";

const creators = [
  { id: "c1", handle: "jane.doe" },
  { id: "c2", handle: null },
];

describe("planHandleLinks", () => {
  it("links by normalised handle with 0.9 for one asset and 0.5 for several", () => {
    const one = planHandleLinks({
      orgId: "o1",
      ads: [{ id: "a1", partnership_handle: "@Jane.Doe" }],
      assets: [{ id: "s1", creator_id: "c1" }],
      creators,
      existing: [],
    });
    expect(one).toEqual([{ org_id: "o1", ad_id: "a1", asset_id: "s1", match_method: "handle", confidence: 0.9 }]);
    const many = planHandleLinks({
      orgId: "o1",
      ads: [{ id: "a2", partnership_handle: "jane.doe" }],
      assets: [
        { id: "s1", creator_id: "c1" },
        { id: "s2", creator_id: "c1" },
        { id: "s3", creator_id: "c2" },
      ],
      creators,
      existing: [],
    });
    expect(many.map((r) => [r.asset_id, r.confidence])).toEqual([
      ["s1", 0.5],
      ["s2", 0.5],
    ]);
  });

  it("skips existing links so re-running adds nothing", () => {
    const rows = planHandleLinks({
      orgId: "o1",
      ads: [{ id: "a1", partnership_handle: "jane.doe" }],
      assets: [{ id: "s1", creator_id: "c1" }],
      creators,
      existing: [{ ad_id: "a1", asset_id: "s1" }],
    });
    expect(rows).toEqual([]);
  });
});

describe("manualLinkRow", () => {
  it("stores the method with confidence 1", () => {
    expect(manualLinkRow({ orgId: "o1", adId: "a1", assetId: "s1", method: "creative_id", userId: "u1" })).toEqual({
      org_id: "o1",
      ad_id: "a1",
      asset_id: "s1",
      match_method: "creative_id",
      confidence: 1,
      linked_by: "u1",
    });
  });
});

describe("assetEndDates", () => {
  it("falls back to unknown without confirmed terms", () => {
    expect(assetEndDates([], "s1")).toEqual([null]);
    expect(assetEndDates([{ asset_id: "s1", end_date: "2026-01-01" }], "s1")).toEqual(["2026-01-01"]);
  });
});
