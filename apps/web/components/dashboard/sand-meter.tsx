import type { RightsStatus } from "@hourglass/core";
import { stagger } from "@/components/common/motion";
import { STATUS_TONE, TONE_DOT } from "@/components/common/tone";
import { cn } from "@/lib/utils";

const GRAINS = 10;

/** Unknown-status grains are dimmed further than the shared muted dot. */
function fillFor(status: RightsStatus): string {
  return status === "unknown" ? "bg-muted-foreground/40" : TONE_DOT[STATUS_TONE[status]];
}

/** A row of sand grains: the filled ones are the share of the term still left (see `remainingShare`). */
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
          className={cn("rise size-1.5 rounded-full", i < filled ? fillFor(status) : "bg-current opacity-15")}
          style={stagger(index + i * 0.4)}
        />
      ))}
    </span>
  );
}
