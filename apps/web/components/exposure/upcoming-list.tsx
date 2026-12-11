import Link from "next/link";
import { formatUsd } from "@hourglass/core";
import { stagger } from "@/components/common/motion";
import { formatDaysLeft, formatDate } from "@/lib/dashboard/format";
import type { UpcomingRow } from "@/lib/data/exposure";
import { routes } from "@/lib/routes";

/** Running assets about to lapse: what each will start costing per day if nothing is done. */
export function UpcomingList({ items }: { items: UpcomingRow[] }) {
  return (
    <section className="rise surface p-5" style={stagger(3)}>
      <h2 className="text-base tracking-tight">About to start accruing</h2>
      <ul className="mt-3 divide-y">
        {items.map((item) => (
          <li key={`${item.termId}:${item.assetId}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{item.assetName}</p>
              <p className="text-xs text-muted-foreground">
                {item.creatorName ?? "Unknown creator"} · ends {formatDate(item.endDate)} (
                {formatDaysLeft(item.daysLeft)})
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-muted-foreground tabular-nums">{formatUsd(item.dailyCents)}/day after</span>
              <Link href={routes.renewal(item.termId)} className="font-medium text-iris">
                Renew
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
