import { describe, expect, test } from "vitest";
import {
  buildExposureReport,
  dailyFeeCents,
  DEFAULT_BASE_FEE_CENTS,
  DEFAULT_MONTHLY_RATE_PERCENT,
  type ExposureTerm,
} from "./index.ts";

const today = "2026-06-01";
const defaults = { baseFeeCents: DEFAULT_BASE_FEE_CENTS, monthlyRatePercent: DEFAULT_MONTHLY_RATE_PERCENT };

const term = (over: Partial<ExposureTerm> & Pick<ExposureTerm, "id" | "assetId">): ExposureTerm => ({
  endDate: "2026-05-02",
  baseFeeCents: 100_000,
  monthlyRatePercent: 30,
  ...over,
});

function report(terms: ExposureTerm[], adStatus: "active" | "paused" = "active") {
  return buildExposureReport({
    terms,
    links: [
      { adId: "a1", assetId: "s1" },
      { adId: "a2", assetId: "s1" },
      { adId: "a3", assetId: "s2" },
    ],
    ads: [
      { id: "a1", status: adStatus },
      { id: "a2", status: "paused" },
      { id: "a3", status: adStatus },
    ],
    today,
    defaults,
  });
}

describe("dailyFeeCents", () => {
  test("is a thirtieth of base × monthly rate", () => {
    expect(dailyFeeCents(100_000, 30)).toBe(1_000);
  });
});

describe("buildExposureReport", () => {
  test("accrues base × rate ÷ 30 per lapsed day on running ads", () => {
    const r = report([term({ id: "t1", assetId: "s1" })]);
    expect(r.items).toEqual([
      expect.objectContaining({
        termId: "t1",
        endDate: "2026-05-02",
        daysOverrun: 30,
        runningAdIds: ["a1"],
        accruedCents: 30_000,
        dailyCents: 1_000,
        estimated: false,
      }),
    ]);
    expect(r.totalCents).toBe(30_000);
    expect(r.dailyCents).toBe(1_000);
  });

  test("ignores lapsed assets whose ads are all paused", () => {
    expect(report([term({ id: "t1", assetId: "s1" })], "paused").items).toEqual([]);
  });

  test("uses the org defaults when a term has no fee and counts it as estimated", () => {
    const r = report([term({ id: "t1", assetId: "s1", baseFeeCents: null })]);
    expect(r.items[0]).toMatchObject({ baseFeeCents: DEFAULT_BASE_FEE_CENTS, estimated: true });
    expect(r.estimatedCount).toBe(1);
  });

  test("a renewed asset is measured against its latest term only", () => {
    const r = report([
      term({ id: "old", assetId: "s1", endDate: "2026-01-01" }),
      term({ id: "new", assetId: "s1", endDate: "2026-12-31" }),
    ]);
    expect(r.items).toEqual([]);
    expect(r.upcoming).toEqual([]);
  });

  test("skips assets with an open-ended term", () => {
    const r = report([term({ id: "t1", assetId: "s1" }), term({ id: "t2", assetId: "s1", endDate: null })]);
    expect(r.items).toEqual([]);
  });

  test("lists terms lapsing within the expiring window as upcoming, soonest first", () => {
    const r = report([
      term({ id: "t1", assetId: "s1", endDate: "2026-06-10" }),
      term({ id: "t2", assetId: "s2", endDate: "2026-06-01" }),
      term({ id: "t3", assetId: "s3", endDate: "2026-06-05" }),
    ]);
    expect(r.items).toEqual([]);
    expect(r.upcoming.map((u) => [u.termId, u.daysLeft])).toEqual([
      ["t2", 0],
      ["t1", 9],
    ]);
  });

  test("sorts items by accrued amount, largest first", () => {
    const r = report([
      term({ id: "t1", assetId: "s1", endDate: "2026-05-25" }),
      term({ id: "t2", assetId: "s2", endDate: "2026-03-01" }),
    ]);
    expect(r.items.map((i) => i.termId)).toEqual(["t2", "t1"]);
    expect(r.totalCents).toBe(r.items[0]!.accruedCents + r.items[1]!.accruedCents);
  });
});
