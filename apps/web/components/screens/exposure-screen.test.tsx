import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ExposureView } from "@/lib/data/exposure";
import { routes } from "@/lib/routes";
import { ExposureScreen } from "./exposure-screen";

const action = vi.fn(async () => ({ ok: true }));

const item = {
  termId: "t1",
  assetId: "s1",
  endDate: "2026-05-02",
  daysOverrun: 30,
  runningAdIds: ["a1"],
  baseFeeCents: 150_000,
  monthlyRatePercent: 30,
  estimated: true,
  accruedCents: 45_000,
  dailyCents: 1_500,
  assetName: "Unboxing hook v2",
  creatorName: "Jane",
  ads: [{ id: "a1", label: "Spring push" }],
};

const view = (items: ExposureView["items"]): ExposureView => ({
  items,
  upcoming: [],
  totalCents: items.reduce((s, i) => s + i.accruedCents, 0),
  dailyCents: items.reduce((s, i) => s + i.dailyCents, 0),
  estimatedCount: items.filter((i) => i.estimated).length,
  defaults: { baseFeeCents: 150_000, monthlyRatePercent: 30 },
});

function render(items: ExposureView["items"], allowed: boolean): string {
  return renderToStaticMarkup(
    <ExposureScreen view={view(items)} allowed={allowed} saveDefaultFees={action} saveTermFees={action} />,
  );
}

describe("ExposureScreen", () => {
  it("shows the total to every plan but hides the breakdown without the feature", () => {
    const html = render([item], false);
    expect(html).toContain("$450.00");
    expect(html).toContain("is a paid feature");
    expect(html).not.toContain("Unboxing hook v2");
  });

  it("lists each asset with its renewal link when the plan includes the breakdown", () => {
    const html = render([item], true);
    expect(html).toContain("Unboxing hook v2");
    expect(html).toContain(`href="${routes.renewal("t1")}"`);
    expect(html).toContain("+$15.00/day");
    expect(html).not.toContain("is a paid feature");
  });

  it("shows the all-clear state when nothing is accruing", () => {
    expect(render([], false)).toContain("in the clear");
  });
});
