import { renderToStaticMarkup } from "react-dom/server";
import type { PlanId } from "@hourglass/core";
import type { CellContext } from "@tanstack/react-table";
import { describe, expect, it } from "vitest";
import { PlanProvider } from "@/components/common/plan-context";
import type { DashboardRow } from "@/lib/dashboard/rows";
import { routes } from "@/lib/routes";
import { RenewAction, rightsColumns } from "./rights-table-columns";

const expired: DashboardRow = {
  key: "asset-1:term-1",
  assetId: "asset-1",
  assetName: "Summer Launch Reel",
  creatorName: "Jane Doe",
  creatorHandle: "@janedoe",
  usageType: "organic",
  channels: ["instagram"],
  startDate: "2026-01-01",
  endDate: "2026-06-26",
  daysLeft: -167,
  status: "expired",
  confirmed: true,
  contractId: "contract-1",
};

function statusCell(plan: PlanId, row: DashboardRow): string {
  const cell = rightsColumns.find((c) => c.id === "status")?.cell;
  if (typeof cell !== "function") throw new Error("status column has no cell renderer");
  // The status cell only reads `row.original`.
  const ctx = { row: { original: row } } as unknown as CellContext<DashboardRow, unknown>;
  return renderToStaticMarkup(<PlanProvider plan={plan}>{cell(ctx)}</PlanProvider>);
}

describe("RenewAction", () => {
  it("links to the renewal (which opens as a dialog) on plans with renewals", () => {
    const html = renderToStaticMarkup(
      <PlanProvider plan="growth">
        <RenewAction termId="term-1" />
      </PlanProvider>,
    );
    expect(html).toContain(`href="${routes.renewal("term-1")}"`);
    expect(html).not.toContain("data-paid-feature");
  });

  it("is disabled and marked as paid instead of opening the dialog on plans without", () => {
    const html = renderToStaticMarkup(
      <PlanProvider plan="free">
        <RenewAction termId="term-1" />
      </PlanProvider>,
    );
    expect(html).not.toContain(routes.renewal("term-1"));
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-paid-feature="renewals"');
  });
});

describe("rights table status column", () => {
  it("gates Renew on the org's plan", () => {
    expect(statusCell("agency", expired)).toContain(`href="${routes.renewal("term-1")}"`);
    const gated = statusCell("starter", expired);
    expect(gated).not.toContain(routes.renewal("term-1"));
    expect(gated).toContain('data-paid-feature="renewals"');
  });

  it("shows no Renew for terms that aren't ending", () => {
    const ok = { ...expired, status: "ok" as const, daysLeft: 63 };
    for (const plan of ["free", "growth"] as const) {
      const html = statusCell(plan, ok);
      expect(html).not.toContain("Renew");
      expect(html).not.toContain("data-paid-feature");
    }
  });
});
