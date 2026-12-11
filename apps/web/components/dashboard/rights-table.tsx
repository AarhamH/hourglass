"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { EmptyState } from "@/components/common/empty-state";
import { stagger } from "@/components/common/motion";
import { NudgeArrow } from "@/components/common/nudge-arrow";
import { useFocusShortcut } from "@/components/common/use-focus-shortcut";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  type DashboardRow,
  matchesStatus,
  matchesText,
  type StatusCounts,
  type StatusFilter,
} from "@/lib/dashboard/rows";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { responsiveClass, rightsColumns } from "./rights-table-columns";
import { StatusFilterBar } from "./status-filter-bar";
import { Search, Upload } from "lucide-react";

const FILTER_SHORTCUT = "/";

function ariaSort(sorted: false | "asc" | "desc"): "ascending" | "descending" | "none" {
  if (sorted === "asc") return "ascending";
  if (sorted === "desc") return "descending";
  return "none";
}

/** Sortable, filterable list of every asset's licence terms. */
export function RightsTable({ rows, counts }: { rows: DashboardRow[]; counts: StatusCounts }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "daysLeft", desc: false }]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const filterRef = useRef<HTMLInputElement>(null);
  useFocusShortcut(filterRef, FILTER_SHORTCUT);

  const data = useMemo(
    () => rows.filter((r) => matchesText(r, text) && matchesStatus(r, status)),
    [rows, text, status],
  );
  const filterCounts = useMemo<Record<StatusFilter, number>>(
    () => ({ all: rows.length, ...counts, unconfirmed: rows.filter((r) => !r.confirmed).length }),
    [rows, counts],
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table returns mutable instances by design
  const table = useReactTable({
    data,
    columns: rightsColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    sortDescFirst: false,
  });

  if (rows.length === 0) {
    return (
      <EmptyState
        size="lg"
        title={
          <>
            Nothing in the <span className="text-iris">glass</span> yet.
          </>
        }
        description="Upload a signed creator contract. Its usage terms land here once you confirm them."
        action={
          <Button asChild className="group mt-2 h-10 px-5">
            <Link href={routes.newContract}>
              <Upload aria-hidden />
              Upload your first contract
              <NudgeArrow />
            </Link>
          </Button>
        }
      />
    );
  }

  const visibleRows = table.getRowModel().rows;

  return (
    <div className="space-y-6">
      <div className="flex rise flex-wrap items-center justify-between gap-3" style={stagger(2)}>
        <StatusFilterBar counts={filterCounts} value={status} onChange={setStatus} />
        <div className="relative w-full sm:max-w-xs">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={filterRef}
            placeholder="Filter by asset or creator"
            aria-label="Filter by asset or creator"
            aria-keyshortcuts={FILTER_SHORTCUT}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setText("");
                e.currentTarget.blur();
              }
            }}
            className="bg-card pr-9 pl-9"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border bg-muted px-1.5 font-mono text-[0.65rem] text-muted-foreground">
            {FILTER_SHORTCUT}
          </kbd>
        </div>
      </div>
      <div className="rise overflow-hidden surface" style={stagger(3)}>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted();
                  return (
                    <TableHead key={h.id} className={responsiveClass(h.column.id)} aria-sort={ariaSort(sorted)}>
                      <button
                        type="button"
                        className="hover:text-foreground"
                        onClick={h.column.getToggleSortingHandler()}
                      >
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
            {visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={rightsColumns.length} className="py-10 text-center text-muted-foreground">
                  No rows match the filters.
                </TableCell>
              </TableRow>
            ) : (
              visibleRows.map((row) => {
                const href = routes.contractReview(row.original.contractId);
                return (
                  <TableRow key={row.original.key} className="group/row rise" style={stagger(Math.min(row.index, 12))}>
                    {row.getVisibleCells().map((cell, i, cells) => {
                      const isFirst = i === 0;
                      const isLast = i === cells.length - 1;
                      const content = flexRender(cell.column.columnDef.cell, cell.getContext());
                      return (
                        <TableCell
                          key={cell.id}
                          className={cn(responsiveClass(cell.column.id), isLast && "relative md:pr-24")}
                        >
                          {isFirst ? (
                            <Link
                              href={href}
                              className="font-medium decoration-sand decoration-2 underline-offset-4 group-hover/row:underline"
                            >
                              {content}
                            </Link>
                          ) : (
                            content
                          )}
                          {isLast ? (
                            <Link
                              href={href}
                              tabIndex={-1}
                              className="absolute top-1/2 right-4 hidden translate-x-1 -translate-y-1/2 text-sm font-medium text-iris opacity-0 transition-all duration-200 group-hover/row:translate-x-0 group-hover/row:opacity-100 md:block"
                            >
                              Review →
                            </Link>
                          ) : null}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
