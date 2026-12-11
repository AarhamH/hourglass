import { Eye } from "lucide-react";
import { SCAN_VERDICTS } from "@hourglass/core";
import { EmptyState } from "@/components/common/empty-state";
import { stagger } from "@/components/common/motion";
import { PageHeader } from "@/components/common/page-header";
import { FindingsTable } from "@/components/scans/findings-table";
import { PrintButton } from "@/components/scans/print-button";
import { VerdictPill } from "@/components/scans/verdict-pill";
import type { CreatorScanReport } from "@/lib/data/creator-scan";
import { formatDate } from "@/lib/dashboard/format";

export type CreatorScanScreenProps = { report: CreatorScanReport };

function headline({ claimable, no_rights }: CreatorScanReport["summary"]): string {
  if (claimable === 0 && no_rights === 0) return "A creator would find nothing to invoice you for.";
  const parts: string[] = [];
  if (claimable > 0) parts.push(`${claimable} ${claimable === 1 ? "ad is" : "ads are"} live after the rights ended`);
  if (no_rights > 0)
    parts.push(`${no_rights} partnership ${no_rights === 1 ? "ad has" : "ads have"} no rights on file`);
  return `${parts.join(", and ")}.`;
}

/** The creator's-eye report: the brand's public ads, judged against its own ledger, ready to act on or file. */
export function CreatorScanScreen({ report }: CreatorScanScreenProps) {
  const { summary, findings } = report;
  const atRisk = summary.claimable + summary.no_rights;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="What a creator sees"
        icon={<Eye />}
        eyebrow={`Scanned ${formatDate(report.createdAt)} · ${summary.total} public ${summary.total === 1 ? "ad" : "ads"}`}
        description={
          <>
            Creators and recovery services check the public Ad Library every day. This is the same view, checked against
            your contracts.{" "}
            <a href={report.pageUrl} target="_blank" rel="noreferrer" className="text-iris print:hidden">
              Open the scanned page
            </a>
          </>
        }
        actions={<PrintButton />}
      />
      <section className="grid rise gap-4 sm:grid-cols-3" style={stagger(1)} aria-label="Scan summary">
        <div className="surface p-5 sm:col-span-2">
          <p className="eyebrow">Ads a creator could act on today</p>
          <p className={`mt-2 font-display text-5xl font-semibold tabular-nums ${atRisk ? "text-stop" : "text-go"}`}>
            {atRisk}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{headline(summary)}</p>
        </div>
        <ul className="flex flex-col gap-2 surface p-5 text-sm">
          {SCAN_VERDICTS.map((v) => (
            <li key={v} className="flex items-center justify-between gap-3">
              <VerdictPill verdict={v} />
              <span className="tabular-nums">{summary[v]}</span>
            </li>
          ))}
        </ul>
      </section>
      {findings.length > 0 ? (
        <FindingsTable findings={findings} />
      ) : (
        <EmptyState title="No ads on that page." description="Open your brand's Ad Library page and scan again." />
      )}
    </div>
  );
}
