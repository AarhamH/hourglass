import { describe, expect, it } from "vitest";
import type { DashboardRow } from "./rows";
import { summaryLine } from "./summary-line";

function row(over: Partial<DashboardRow>): DashboardRow {
  return {
    key: Math.random().toString(),
    assetId: "a",
    assetName: "Asset",
    creatorName: null,
    creatorHandle: null,
    usageType: "paid",
    channels: [],
    startDate: null,
    endDate: null,
    daysLeft: null,
    status: "ok",
    confirmed: true,
    contractId: "c",
    ...over,
  };
}

describe("summaryLine", () => {
  it("nudges an upload when there are no rows", () => {
    expect(summaryLine([])).toMatch(/Upload/);
  });

  it("reports expired, expiring, the next end date and unconfirmed terms", () => {
    const line = summaryLine([
      row({ status: "expired", daysLeft: -3 }),
      row({ status: "expiring", daysLeft: 12 }),
      row({ status: "ok", daysLeft: 90 }),
      row({ confirmed: false, status: "ok", daysLeft: 1 }),
    ]);
    expect(line).toBe(
      "1 ad needs pulling. 1 licence is ending soon. Next licence ends in 12 days. 1 term is waiting for review.",
    );
  });

  it("is reassuring when nothing needs attention", () => {
    expect(summaryLine([row({ status: "ok", daysLeft: null })])).toMatch(/Everything is in licence/);
  });

  it("says today when a licence ends today", () => {
    expect(summaryLine([row({ status: "expiring", daysLeft: 0 })])).toContain("A licence ends today.");
  });
});
