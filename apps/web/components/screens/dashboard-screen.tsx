import { PageHeader } from "@/components/common/page-header";
import { stagger } from "@/components/common/motion";
import { NextUp } from "@/components/dashboard/next-up";
import { RightsTable } from "@/components/dashboard/rights-table";
import { RightsTimeline } from "@/components/dashboard/rights-timeline";
import { type DashboardRow, nextToExpire, summarize } from "@/lib/dashboard/rows";
import { summaryLine } from "@/lib/dashboard/summary-line";
import { timelineItems } from "@/lib/dashboard/timeline";

export type DashboardScreenProps = {
  rows: DashboardRow[];
  orgName: string | null;
  /** Today's date, already formatted for display. */
  dateLabel: string;
};

export function DashboardScreen({ rows, orgName, dateLabel }: DashboardScreenProps) {
  const hasRows = rows.length > 0;
  return (
    <div className="space-y-8">
      <PageHeader
        variant="hero"
        title="Dashboard"
        eyebrow={
          <>
            {orgName ? (
              <>
                <span className="text-foreground">{orgName}</span>
                <span className="mx-2 text-border">/</span>
              </>
            ) : null}
            {dateLabel}
          </>
        }
        description={summaryLine(rows)}
        actions={hasRows ? <NextUp row={nextToExpire(rows)} /> : null}
      />
      {hasRows ? (
        <section
          className="rise rounded-xl border bg-card px-6 pt-5 pb-4 shadow-[0_1px_2px_rgb(36_34_58/0.05),0_12px_32px_-16px_rgb(36_34_58/0.12)]"
          style={stagger(1)}
        >
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-base tracking-tight">Licence end dates</h2>
            <p className="text-xs text-muted-foreground">Last two weeks and the next 90 days</p>
          </div>
          <RightsTimeline items={timelineItems(rows)} />
        </section>
      ) : null}
      <RightsTable rows={rows} counts={summarize(rows)} />
    </div>
  );
}
