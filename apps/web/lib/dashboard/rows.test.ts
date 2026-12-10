import { describe, expect, it } from "vitest";
import {
  buildDashboardRows,
  compareDefault,
  matchesStatus,
  matchesText,
  summarize,
  type TermInput,
} from "./rows";

const today = "2026-06-15";
const assets = [
  { id: "a1", name: "Hero reel", contract_id: "c1", creator_id: null },
  { id: "a2", name: "Teaser", contract_id: "c1", creator_id: null },
  { id: "a3", name: "Bare", contract_id: "c2", creator_id: null },
];
const creators = [{ id: "cr1", name: "Jane Doe", handle: "@jane" }];
const contracts = [
  { id: "c1", creator_id: "cr1" },
  { id: "c2", creator_id: null },
];
const term = (o: Partial<TermInput>): TermInput => ({
  id: "t",
  contract_id: "c1",
  asset_id: null,
  usage_type: "paid_social",
  channels: ["instagram"],
  start_date: "2026-01-01",
  end_date: "2026-12-31",
  confirmed_at: "2026-01-02T00:00:00Z",
  ...o,
});
const build = (terms: TermInput[]) => buildDashboardRows({ assets, terms, creators, contracts, today });

describe("buildDashboardRows", () => {
  it("fans out null asset_id terms to all contract assets", () => {
    const rows = build([term({ id: "t1" })]);
    expect(rows.filter((r) => r.contractId === "c1").map((r) => r.assetId)).toEqual(["a1", "a2"]);
    expect(rows[0]!.creatorName).toBe("Jane Doe");
  });
  it("targets a single asset when asset_id set", () => {
    const rows = build([term({ id: "t1", asset_id: "a1" })]);
    expect(rows.filter((r) => r.assetId === "a2")[0]!.status).toBe("unknown");
    expect(rows.filter((r) => r.assetId === "a1")).toHaveLength(1);
  });
  it("gives assets without terms an unknown row", () => {
    const rows = build([]);
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.status === "unknown" && r.daysLeft === null)).toBe(true);
  });
  it.each([
    ["2026-06-15", 0, "expiring"],
    ["2026-06-29", 14, "expiring"],
    ["2026-06-30", 15, "ok"],
    ["2026-06-14", -1, "expired"],
  ])("boundary %s", (end, days, status) => {
    const r = build([term({ end_date: end })])[0]!;
    expect(r.daysLeft).toBe(days);
    expect(r.status).toBe(status);
  });
  it("carries the confirmed flag", () => {
    expect(build([term({ confirmed_at: null })])[0]!.confirmed).toBe(false);
  });
});

describe("sort and filter helpers", () => {
  const rows = build([
    term({ id: "x", asset_id: "a1", end_date: "2026-12-01" }),
    term({ id: "y", asset_id: "a1", end_date: "2026-06-10", confirmed_at: null }),
    term({ id: "z", asset_id: "a2", end_date: "2026-06-20" }),
  ]);
  it("sorts by days left with unconfirmed last", () => {
    const sorted = rows
      .filter((r) => r.assetId !== "a3")
      .sort(compareDefault)
      .map((r) => r.key);
    expect(sorted).toEqual(["a2:z", "a1:x", "a1:y"]);
  });
  it("default sort puts unconfirmed and no-end-date rows after confirmed ones", () => {
    const sorted = build([
      term({ id: "u", asset_id: "a1", end_date: "2026-06-01", confirmed_at: null }),
      term({ id: "n", asset_id: "a1", end_date: null }),
      term({ id: "c", asset_id: "a1", end_date: "2026-12-01" }),
    ])
      .filter((r) => r.assetId === "a1")
      .sort(compareDefault)
      .map((r) => r.key);
    expect(sorted).toEqual(["a1:c", "a1:n", "a1:u"]);
  });
  it("filters by status", () => {
    expect(rows.filter((r) => matchesStatus(r, "unconfirmed")).map((r) => r.key)).toContain("a1:y");
    expect(rows.filter((r) => matchesStatus(r, "expired"))).toHaveLength(0);
    expect(rows.filter((r) => matchesStatus(r, "expiring")).map((r) => r.key)).toEqual(["a2:z"]);
  });
  it("filters by text on asset, creator, handle", () => {
    expect(matchesText(rows[0]!, "hero")).toBe(true);
    expect(matchesText(rows[0]!, "JANE")).toBe(true);
    expect(matchesText(rows[0]!, "@jane")).toBe(true);
    expect(matchesText(rows[0]!, "nope")).toBe(false);
  });
  it("summarizes confirmed rows", () => {
    expect(summarize(rows)).toEqual({ expired: 0, expiring: 1, ok: 1 });
  });
});
