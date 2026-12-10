import Link from "next/link";
import type { DashboardRow } from "@/lib/dashboard/rows";
import { SandMeter, remainingShare } from "@/components/dashboard/sand-meter";
import { cn } from "@/lib/utils";

/** The confirmed term that ends soonest (today or later), if any. */
export function nextToExpire(rows: DashboardRow[]): DashboardRow | null {
  return (
    rows
      .filter((r) => r.confirmed && r.daysLeft !== null && r.daysLeft >= 0)
      .sort((a, b) => (a.daysLeft as number) - (b.daysLeft as number))[0] ?? null
  );
}

export function NextUp({ row }: { row: DashboardRow | null }) {
  if (!row) {
    return (
      <div className="flex w-full max-w-sm items-center gap-4 rounded-xl border bg-card px-5 py-4">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-go-soft text-go">
          ✓
        </span>
        <div>
          <p className="text-xs text-muted-foreground">Next to expire</p>
          <p className="mt-1 text-sm font-medium">Nothing ends in the next 90 days.</p>
        </div>
      </div>
    );
  }
  const days = row.daysLeft as number;
  const urgent = days <= 14;
  return (
    <Link
      href={`/contracts/${row.contractId}/review`}
      className={cn(
        "group relative flex w-full max-w-sm items-center gap-4 overflow-hidden rounded-xl border bg-card px-5 py-4 transition-colors hover:border-foreground/20",
        "before:absolute before:inset-y-0 before:left-0 before:w-1",
        urgent ? "before:bg-warn" : "before:bg-iris",
      )}
    >
      <div className="text-center">
        <p className={cn("font-display text-4xl leading-none font-semibold tabular-nums", urgent ? "text-warn" : "text-iris")}>
          {days}
        </p>
        <p className="mt-1 text-[0.65rem] tracking-wide text-muted-foreground uppercase">{days === 1 ? "day" : "days"}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">Next to expire</p>
        <p className="mt-0.5 truncate text-sm font-medium">{row.assetName}</p>
        <p className="truncate text-xs text-muted-foreground">
          {[row.creatorName, row.usageType].filter(Boolean).join(" · ")}
          {row.endDate ? ` · ends ${row.endDate}` : ""}
        </p>
        <SandMeter
          share={remainingShare(row.startDate, row.endDate)}
          status={row.status}
          className="mt-2 text-foreground"
        />
      </div>
      <span aria-hidden className="text-muted-foreground transition-transform duration-200 group-hover:translate-x-1">
        →
      </span>
    </Link>
  );
}
