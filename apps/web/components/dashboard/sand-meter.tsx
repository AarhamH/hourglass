import type { RightsStatus } from "@hourglass/core";
import { cn } from "@/lib/utils";

const FILL: Record<RightsStatus, string> = {
  ok: "bg-go",
  expiring: "bg-warn",
  expired: "bg-stop",
  unknown: "bg-muted-foreground/40",
};

/** Share of the licence term still remaining, 0..1. Null when dates are missing. */
export function remainingShare(start: string | null, end: string | null, today: Date = new Date()): number | null {
  if (!start || !end) return null;
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null;
  return Math.min(1, Math.max(0, (e - today.getTime()) / (e - s)));
}

const GRAINS = 10;

/** A row of sand grains: the filled ones are the share of the term still left. */
export function SandMeter({
  share,
  status,
  index = 0,
  className,
}: {
  share: number | null;
  status: RightsStatus;
  index?: number;
  className?: string;
}) {
  if (share === null) return null;
  const filled = share <= 0 ? 0 : Math.max(1, Math.round(share * GRAINS));
  return (
    <span
      className={cn("flex items-center gap-[3px]", className)}
      role="meter"
      aria-label="Share of term remaining"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
    >
      {Array.from({ length: GRAINS }, (_, i) => (
        <span
          key={i}
          className={cn("rise size-1.5 rounded-full", i < filled ? FILL[status] : "bg-current opacity-15")}
          style={{ "--i": index + i * 0.4 } as React.CSSProperties}
        />
      ))}
    </span>
  );
}
