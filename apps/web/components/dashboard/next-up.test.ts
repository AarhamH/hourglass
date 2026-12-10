import { describe, expect, it } from "vitest";
import type { DashboardRow } from "@/lib/dashboard/rows";
import { nextToExpire } from "./next-up";

const row = (key: string, daysLeft: number | null, confirmed = true): DashboardRow => ({
  key,
  assetId: key,
  assetName: key,
  creatorName: null,
  creatorHandle: null,
  usageType: null,
  channels: [],
  startDate: null,
  endDate: null,
  daysLeft,
  status: "ok",
  confirmed,
  contractId: "c",
});

describe("nextToExpire", () => {
  it("picks the soonest confirmed term that has not ended", () => {
    expect(nextToExpire([row("a", 40), row("b", -2), row("c", 9), row("d", 1, false)])?.key).toBe("c");
  });
  it("returns null when nothing is upcoming", () => {
    expect(nextToExpire([row("a", -5), row("b", null)])).toBeNull();
  });
});
