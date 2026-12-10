"use client";

import { TONE_DOT } from "@/components/common/tone";
import type { StatusFilter } from "@/lib/dashboard/rows";
import { cn } from "@/lib/utils";

const FILTERS: { key: StatusFilter; label: string; dot?: string }[] = [
  { key: "all", label: "All" },
  { key: "expired", label: "Expired", dot: TONE_DOT.stop },
  { key: "expiring", label: "Expiring", dot: TONE_DOT.warn },
  { key: "ok", label: "In licence", dot: TONE_DOT.go },
  { key: "unconfirmed", label: "Unconfirmed", dot: TONE_DOT.muted },
];

/** Segmented status filter with a count per option. "Unconfirmed" only shows when there are some. */
export function StatusFilterBar({
  counts,
  value,
  onChange,
}: {
  counts: Record<StatusFilter, number>;
  value: StatusFilter;
  onChange: (next: StatusFilter) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Filter by status"
      className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border/70 bg-secondary/50 p-1"
    >
      {FILTERS.filter((f) => f.key !== "unconfirmed" || counts.unconfirmed > 0).map((f) => {
        const active = value === f.key;
        return (
          <button
            key={f.key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(f.key)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-[background-color,color,box-shadow,scale] duration-150 ease-[var(--ease-snap)] active:scale-[0.96]",
              active
                ? "bg-primary text-primary-foreground shadow-[0_4px_12px_-4px_rgb(79_85_160/0.6)]"
                : "text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-xs",
            )}
          >
            {f.dot ? <span className={cn("size-1.5 rounded-full", f.dot, active && "ring-2 ring-white/40")} /> : null}
            {f.label}
            <span
              className={cn(
                "font-mono text-xs tabular-nums",
                active ? "text-primary-foreground/80" : "text-muted-foreground/80",
              )}
            >
              {counts[f.key]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
