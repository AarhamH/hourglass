import type { ColumnDef } from "@tanstack/react-table";
import type { RightsStatus } from "@hourglass/core";
import Link from "next/link";
import { PlanGate } from "@/components/common/plan-gate";
import { SandMeter } from "@/components/dashboard/sand-meter";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { formatDate, formatDaysLeft } from "@/lib/dashboard/format";
import { compareDefault, type DashboardRow, remainingShare } from "@/lib/dashboard/rows";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type RightsColumnId = "asset" | "creator" | "usage" | "endDate" | "daysLeft" | "status";

/** Sort rank for the status column; unconfirmed rows always sort last. */
const STATUS_ORDER: Record<RightsStatus, number> = { expired: 0, expiring: 1, ok: 2, unknown: 3 };
const UNCONFIRMED_ORDER = 4;

const statusRank = (r: DashboardRow): number => (r.confirmed ? STATUS_ORDER[r.status] : UNCONFIRMED_ORDER);

function daysLeftTone(r: DashboardRow): string {
  if (!r.confirmed) return "text-muted-foreground";
  if (r.status === "expired") return "text-stop";
  if (r.status === "expiring") return "text-warn";
  return "";
}

/** Secondary columns hide on narrow screens instead of letting the table overflow. */
const RESPONSIVE_COLUMN_CLASS: Partial<Record<RightsColumnId, string>> = {
  creator: "hidden md:table-cell",
  usage: "hidden lg:table-cell",
  endDate: "hidden sm:table-cell",
  status: "hidden sm:table-cell",
};

/** Row keys are `assetId:termId`; the term id is what the renewal page needs. */
function renewableTermId(r: DashboardRow): string | null {
  if (!r.confirmed || (r.status !== "expiring" && r.status !== "expired")) return null;
  const termId = r.key.split(":")[1];
  return termId ? termId : null;
}

/** TanStack types column ids as `string`; this keeps the lookup cast-free. */
export function responsiveClass(columnId: string): string | undefined {
  return Object.entries(RESPONSIVE_COLUMN_CLASS).find(([id]) => id === columnId)?.[1];
}

/** Renew for expiring or expired terms: a link, or a disabled, paid-marked label on plans without renewals. */
export function RenewAction({ termId }: { termId: string }) {
  return (
    <PlanGate feature="renewals">
      {(locked) =>
        locked ? (
          <span aria-disabled="true" className="cursor-not-allowed text-sm font-medium text-muted-foreground/70">
            Renew
          </span>
        ) : (
          <Link href={routes.renewal(termId)} className="text-sm font-medium text-primary hover:underline">
            Renew
          </Link>
        )
      }
    </PlanGate>
  );
}

export const rightsColumns: (ColumnDef<DashboardRow> & { id: RightsColumnId })[] = [
  {
    id: "asset",
    header: "Asset",
    accessorFn: (r) => r.assetName,
    cell: ({ row }) => (
      <span>
        {row.original.assetName}
        {row.original.creatorName ? (
          <span className="block text-xs font-normal text-muted-foreground md:hidden">{row.original.creatorName}</span>
        ) : null}
      </span>
    ),
  },
  {
    id: "creator",
    header: "Creator",
    accessorFn: (r) => r.creatorName ?? "",
    cell: ({ row }) => (
      <span>
        {row.original.creatorName ?? "-"}
        {row.original.creatorHandle ? (
          <span className="text-muted-foreground"> {row.original.creatorHandle}</span>
        ) : null}
      </span>
    ),
  },
  {
    id: "usage",
    header: "Usage",
    accessorFn: (r) => r.usageType ?? "",
    cell: ({ row }) => (
      <span>
        {row.original.usageType ?? "-"}
        {row.original.channels.length > 0 ? (
          <span className="text-muted-foreground"> ({row.original.channels.join(", ")})</span>
        ) : null}
      </span>
    ),
  },
  {
    id: "endDate",
    header: "End date",
    accessorFn: (r) => r.endDate ?? "",
    cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.endDate)}</span>,
    sortingFn: (a, b) => (a.original.endDate ?? "9999").localeCompare(b.original.endDate ?? "9999"),
  },
  {
    id: "daysLeft",
    header: "Days left",
    accessorFn: (r) => r.daysLeft,
    cell: ({ row }) => {
      const r = row.original;
      const share = r.confirmed && r.status !== "expired" ? remainingShare(r.startDate, r.endDate) : null;
      return (
        <span className="flex flex-col gap-1.5">
          <span className={cn("font-mono text-sm tabular-nums", daysLeftTone(r))}>{formatDaysLeft(r.daysLeft)}</span>
          <SandMeter share={share} status={r.status} index={row.index} className="text-foreground" />
        </span>
      );
    },
    sortingFn: (a, b) => compareDefault(a.original, b.original),
    sortUndefined: "last",
  },
  {
    id: "status",
    header: "Status",
    accessorFn: (r) => (r.confirmed ? r.status : "unconfirmed"),
    cell: ({ row }) => {
      const termId = renewableTermId(row.original);
      return (
        <span className="flex items-center gap-3">
          <StatusBadge status={row.original.status} confirmed={row.original.confirmed} />
          {termId ? <RenewAction termId={termId} /> : null}
        </span>
      );
    },
    sortingFn: (a, b) => statusRank(a.original) - statusRank(b.original),
  },
];
