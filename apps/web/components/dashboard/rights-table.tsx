"use client";

import Link from "next/link";
import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { SandGlass } from "@/components/brand/sandglass";
import { SandMeter, remainingShare } from "@/components/dashboard/sand-meter";
import { cn } from "@/lib/utils";
import { formatDate, formatDaysLeft } from "@/lib/dashboard/format";
import {
  compareDefault,
  matchesStatus,
  matchesText,
  type DashboardRow,
  type StatusFilter,
} from "@/lib/dashboard/rows";

const STATUS_ORDER = { expired: 0, expiring: 1, ok: 2, unknown: 3 } as const;

const columns: ColumnDef<DashboardRow>[] = [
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
      const tone = !r.confirmed ? "text-muted-foreground" : r.status === "expired" ? "text-stop" : r.status === "expiring" ? "text-warn" : "";
      const share = r.confirmed && r.status !== "expired" ? remainingShare(r.startDate, r.endDate) : null;
      return (
        <span className="flex flex-col gap-1.5">
          <span className={cn("font-mono text-sm tabular-nums", tone)}>{formatDaysLeft(r.daysLeft)}</span>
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
    cell: ({ row }) => <StatusBadge status={row.original.status} confirmed={row.original.confirmed} />,
    sortingFn: (a, b) =>
      (a.original.confirmed ? STATUS_ORDER[a.original.status] : 4) -
      (b.original.confirmed ? STATUS_ORDER[b.original.status] : 4),
  },
];

type Counts = { expired: number; expiring: number; ok: number };

// Hide secondary columns on narrow screens instead of letting the table overflow.
const RESPONSIVE: Record<string, string> = {
  creator: "hidden md:table-cell",
  usage: "hidden lg:table-cell",
  endDate: "hidden sm:table-cell",
  status: "hidden sm:table-cell",
};

const FILTERS: { key: StatusFilter; label: string; dot?: string }[] = [
  { key: "all", label: "All" },
  { key: "expired", label: "Expired", dot: "bg-stop" },
  { key: "expiring", label: "Expiring", dot: "bg-warn" },
  { key: "ok", label: "In licence", dot: "bg-go" },
  { key: "unconfirmed", label: "Unconfirmed", dot: "bg-muted-foreground" },
];

/** Segmented status filter with counts. Replaces the old stat cards and the duplicate dropdown. */
function StatusFilterBar({
  counts,
  status,
  onSelect,
}: {
  counts: Record<StatusFilter, number>;
  status: StatusFilter;
  onSelect: (s: StatusFilter) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Filter by status" className="flex max-w-full gap-1 overflow-x-auto rounded-lg border bg-card p-1">
      {FILTERS.filter((f) => f.key !== "unconfirmed" || counts.unconfirmed > 0).map((f) => {
        const active = status === f.key;
        return (
          <button
            key={f.key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(f.key)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm whitespace-nowrap transition-colors duration-200",
              active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {f.dot ? <span className={cn("size-1.5 rounded-full", f.dot, active && "ring-2 ring-white/40")} /> : null}
            {f.label}
            <span className={cn("font-mono text-xs tabular-nums", active ? "text-primary-foreground/80" : "text-muted-foreground/80")}>
              {counts[f.key]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function RightsTable({ rows, counts }: { rows: DashboardRow[]; counts: Counts }) {
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "daysLeft", desc: false }]);
  const filterRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        filterRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [text, setText] = React.useState("");
  const [status, setStatus] = React.useState<StatusFilter>("all");

  const data = React.useMemo(
    () => rows.filter((r) => matchesText(r, text) && matchesStatus(r, status)),
    [rows, text, status],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    sortDescFirst: false,
  });

  if (rows.length === 0) {
    return (
      <div className="grain rise relative flex flex-col items-center gap-4 overflow-hidden rounded-xl border border-dashed border-sand bg-card px-6 py-16 text-center">
        <SandGlass className="h-28 text-foreground" cycle={6} />
        <p className="font-display font-semibold text-3xl">Nothing in the <span className="text-iris">glass</span> yet.</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Upload a signed creator contract. Its usage terms land here once you confirm them.
        </p>
        <Link
          href="/contracts/new"
          className="group mt-2 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-[#454b93]"
        >
          Upload your first contract
          <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rise flex flex-wrap items-center justify-between gap-3" style={{ "--i": 2 } as React.CSSProperties}>
        <StatusFilterBar
          counts={{
            all: rows.length,
            expired: counts.expired,
            expiring: counts.expiring,
            ok: counts.ok,
            unconfirmed: rows.filter((r) => !r.confirmed).length,
          }}
          status={status}
          onSelect={setStatus}
        />
        <div className="relative w-full sm:max-w-xs">
          <Input
            ref={filterRef}
            placeholder="Filter by asset or creator"
            aria-label="Filter by asset or creator"
            aria-keyshortcuts="/"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setText("");
                e.currentTarget.blur();
              }
            }}
            className="bg-card pr-9"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border bg-muted px-1.5 font-mono text-[0.65rem] text-muted-foreground">
            /
          </kbd>
        </div>
      </div>
      <div className="rise overflow-hidden rounded-lg border bg-card" style={{ "--i": 3 } as React.CSSProperties}>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id}>
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                return (
                  <TableHead
                    key={h.id}
                    className={RESPONSIVE[h.column.id]}
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                  >
                    <button type="button" className="hover:text-foreground" onClick={h.column.getToggleSortingHandler()}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {sorted === "asc" ? " ↑" : sorted === "desc" ? " ↓" : ""}
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="py-10 text-center text-muted-foreground">
                No rows match the filters.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.original.key}
                className="rise group/row"
                style={{ "--i": Math.min(row.index, 12) } as React.CSSProperties}
              >
                {row.getVisibleCells().map((cell, i, cells) => (
                  <TableCell
                    key={cell.id}
                    className={cn(RESPONSIVE[cell.column.id], i === cells.length - 1 && "relative md:pr-24")}
                  >
                    {i === 0 ? (
                      <Link href={`/contracts/${row.original.contractId}/review`} className="font-medium decoration-sand decoration-2 underline-offset-4 group-hover/row:underline">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </Link>
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                    {i === cells.length - 1 ? (
                      <Link
                        href={`/contracts/${row.original.contractId}/review`}
                        tabIndex={-1}
                        className="absolute top-1/2 right-4 hidden -translate-y-1/2 translate-x-1 text-sm font-medium text-iris opacity-0 md:block transition-all duration-200 group-hover/row:translate-x-0 group-hover/row:opacity-100"
                      >
                        Review →
                      </Link>
                    ) : null}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>
    </div>
  );
}
