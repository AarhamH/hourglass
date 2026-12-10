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
import {
  compareDefault,
  matchesStatus,
  matchesText,
  type DashboardRow,
  type StatusFilter,
} from "@/lib/dashboard/rows";

const STATUS_ORDER = { expired: 0, expiring: 1, ok: 2, unknown: 3 } as const;

const columns: ColumnDef<DashboardRow>[] = [
  { id: "asset", header: "Asset", accessorFn: (r) => r.assetName },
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
    cell: ({ row }) => row.original.endDate ?? "-",
    sortingFn: (a, b) => (a.original.endDate ?? "9999").localeCompare(b.original.endDate ?? "9999"),
  },
  {
    id: "daysLeft",
    header: "Days left",
    accessorFn: (r) => r.daysLeft,
    cell: ({ row }) => row.original.daysLeft ?? "-",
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

export function RightsTable({ rows }: { rows: DashboardRow[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "daysLeft", desc: false }]);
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
      <div className="rounded-md border p-8 text-center">
        <p className="mb-2">No assets yet.</p>
        <Link href="/contracts/new" className="underline">
          Upload your first contract
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Input
          placeholder="Filter by asset or creator"
          aria-label="Filter by asset or creator"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="max-w-xs"
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          className="rounded-md border px-2 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="ok">OK</option>
          <option value="expiring">Expiring</option>
          <option value="expired">Expired</option>
          <option value="unconfirmed">Unconfirmed</option>
        </select>
      </div>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id}>
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                return (
                  <TableHead
                    key={h.id}
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                  >
                    <button type="button" className="font-medium" onClick={h.column.getToggleSortingHandler()}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {sorted === "asc" ? " ▲" : sorted === "desc" ? " ▼" : ""}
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
              <TableCell colSpan={columns.length} className="text-center text-muted-foreground">
                No rows match the filters.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.original.key}>
                {row.getVisibleCells().map((cell, i) => (
                  <TableCell key={cell.id}>
                    {i === 0 ? (
                      <Link href={`/contracts/${row.original.contractId}/review`} className="underline">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </Link>
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
