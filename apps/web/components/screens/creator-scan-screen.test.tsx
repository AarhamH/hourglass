import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { summarizeFindings, type ScanFinding } from "@hourglass/core";
import type { CreatorScanReport } from "@/lib/data/creator-scan";
import { CreatorScanScreen } from "./creator-scan-screen";

const finding = (over: Partial<ScanFinding> & Pick<ScanFinding, "adId" | "verdict">): ScanFinding => ({
  startedRunning: "2026-01-01",
  partnerHandle: null,
  isPartnership: false,
  matchedBy: null,
  rightsEndDate: null,
  daysPastEnd: null,
  daysRunning: 152,
  ...over,
});

function render(findings: ScanFinding[]): string {
  const report: CreatorScanReport = {
    id: "scan-1",
    createdAt: "2026-06-01T10:00:00Z",
    pageUrl: "https://www.facebook.com/ads/library/?view_all_page_id=42",
    findings,
    summary: summarizeFindings(findings),
  };
  return renderToStaticMarkup(<CreatorScanScreen report={report} />);
}

describe("CreatorScanScreen", () => {
  it("leads with what a creator could act on, with Ad Library evidence links", () => {
    const html = render([
      finding({ adId: "111", verdict: "claimable", rightsEndDate: "2026-05-02", daysPastEnd: 30, matchedBy: "ad" }),
      finding({ adId: "222", verdict: "no_rights", partnerHandle: "jane", isPartnership: true }),
      finding({ adId: "333", verdict: "covered", rightsEndDate: "2026-12-01" }),
    ]);
    expect(html).toContain("1 ad is live after the rights ended, and 1 partnership ad has no rights on file.");
    expect(html).toContain('href="https://www.facebook.com/ads/library/?id=111"');
    expect(html).toContain("Live 30 days after rights ended on 2 May 2026");
    expect(html).toContain("Partnership with @jane, no contract on file");
  });

  it("says so when there is nothing to invoice", () => {
    expect(render([finding({ adId: "1", verdict: "covered" })])).toContain(
      "A creator would find nothing to invoice you for.",
    );
  });
});
