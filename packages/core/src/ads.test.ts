import { describe, expect, test } from "vitest";
import { adRightsStatus, expiredRunningTermIds, normalizeHandle, suggestHandleLinks } from "./index.ts";

const today = "2026-06-01";

describe("normalizeHandle", () => {
  test("handles forms", () => {
    expect(normalizeHandle("@Name")).toBe("name");
    expect(normalizeHandle("  Name ")).toBe("name");
    expect(normalizeHandle("https://www.instagram.com/Some.One/")).toBe("some.one");
    expect(normalizeHandle("https://tiktok.com/@abc_1")).toBe("abc_1");
  });
  test("invalid", () => {
    expect(normalizeHandle("")).toBeNull();
    expect(normalizeHandle("@")).toBeNull();
    expect(normalizeHandle("bad handle")).toBeNull();
    expect(normalizeHandle("a".repeat(31))).toBeNull();
  });
});

describe("suggestHandleLinks", () => {
  const ads = [
    { id: "a1", partnershipHandle: "@Jane" },
    { id: "a2", partnershipHandle: null },
    { id: "a3", partnershipHandle: "@bob" },
  ];
  const assets = [
    { id: "s1", creatorHandle: "jane" },
    { id: "s2", creatorHandle: "bob" },
    { id: "s3", creatorHandle: "Bob" },
  ];
  test("confidence and no-handle", () => {
    const r = suggestHandleLinks(ads, assets, []);
    expect(r).toEqual([
      { adId: "a1", assetId: "s1", matchMethod: "handle", confidence: 0.9 },
      { adId: "a3", assetId: "s2", matchMethod: "handle", confidence: 0.5 },
      { adId: "a3", assetId: "s3", matchMethod: "handle", confidence: 0.5 },
    ]);
  });
  test("skips existing", () => {
    const r = suggestHandleLinks(ads, assets, [{ adId: "a1", assetId: "s1" }]);
    expect(r.map((x) => x.assetId)).toEqual(["s2", "s3"]);
  });
});

describe("adRightsStatus", () => {
  const f = (status: "active" | "paused", linkedEndDates: (string | null)[]) =>
    adRightsStatus({ status, linkedEndDates, today });
  test("cases", () => {
    expect(f("active", [])).toBe("unlinked");
    expect(f("active", ["2026-12-01"])).toBe("ok");
    expect(f("active", ["2026-06-05"])).toBe("expiring");
    expect(f("paused", ["2026-05-01"])).toBe("expired");
    expect(f("active", ["2026-05-01"])).toBe("expired_running");
    expect(f("active", ["2026-12-01", "2026-06-05", null])).toBe("expiring");
    expect(f("active", ["2026-12-01", null])).toBe("unknown");
    expect(f("active", ["2026-05-01", "2026-06-05"])).toBe("expired_running");
  });
});

describe("expiredRunningTermIds", () => {
  test("only expired terms linked to active ads", () => {
    const ids = expiredRunningTermIds({
      terms: [
        { id: "t2", assetId: "s1", endDate: "2026-05-01" },
        { id: "t1", assetId: "s1", endDate: "2026-05-02" },
        { id: "t3", assetId: "s2", endDate: "2026-05-01" },
        { id: "t4", assetId: "s3", endDate: "2026-12-01" },
        { id: "t5", assetId: "s4", endDate: null },
      ],
      links: [
        { adId: "a1", assetId: "s1" },
        { adId: "a2", assetId: "s1" },
        { adId: "a3", assetId: "s2" },
        { adId: "a1", assetId: "s3" },
        { adId: "a1", assetId: "s4" },
      ],
      ads: [
        { id: "a1", status: "active" },
        { id: "a2", status: "active" },
        { id: "a3", status: "paused" },
      ],
      today,
    });
    expect(ids).toEqual(["t1", "t2"]);
  });
});
