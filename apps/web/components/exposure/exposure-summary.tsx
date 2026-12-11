import { formatUsd } from "@hourglass/core";
import { stagger } from "@/components/common/motion";

export type ExposureSummaryProps = {
  totalCents: number;
  dailyCents: number;
  count: number;
  upcomingCount: number;
  estimatedCount: number;
};

/** The headline: what ads on lapsed rights have run up so far, and how fast it grows. */
export function ExposureSummary({
  totalCents,
  dailyCents,
  count,
  upcomingCount,
  estimatedCount,
}: ExposureSummaryProps) {
  const clear = count === 0;
  return (
    <section className="grid rise gap-4 sm:grid-cols-3" style={stagger(1)} aria-label="Exposure summary">
      <div className="surface p-5 sm:col-span-2">
        <p className="eyebrow">Estimated unpaid usage fees</p>
        <p className={`mt-2 font-display text-5xl font-semibold tabular-nums ${clear ? "text-go" : "text-stop"}`}>
          {formatUsd(totalCents)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {clear
            ? "No running ad is past its rights. Nothing is accruing."
            : `${count} ${count === 1 ? "asset is" : "assets are"} running past ${count === 1 ? "its" : "their"} rights, adding ${formatUsd(dailyCents)} a day until renewed or paused.`}
        </p>
        {estimatedCount > 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {estimatedCount} of these {estimatedCount === 1 ? "uses" : "use"} the default fee because the contract has
            none recorded.
          </p>
        ) : null}
      </div>
      <div className="surface p-5">
        <p className="eyebrow">Starts accruing within 14 days</p>
        <p className="mt-2 font-display text-5xl font-semibold tabular-nums">{upcomingCount}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Running {upcomingCount === 1 ? "asset" : "assets"} whose rights end soon. Renew now to keep the total at zero.
        </p>
      </div>
    </section>
  );
}
