import { STATUS_LABEL, type RightsStatus } from "@hourglass/core";
import { Badge } from "@/components/ui/badge";
import { STATUS_TONE, TONE_BORDER, TONE_DOT, TONE_SOFT } from "@/components/common/tone";
import { cn } from "@/lib/utils";

const BADGE = "gap-1.5 rounded-full px-2.5 text-xs font-medium";

export function StatusBadge({ status, confirmed = true }: { status: RightsStatus; confirmed?: boolean }) {
  if (!confirmed)
    return (
      <Badge variant="outline" className={cn(BADGE, "border-dashed text-muted-foreground")}>
        Unconfirmed
      </Badge>
    );
  const tone = STATUS_TONE[status];
  return (
    <Badge variant="outline" className={cn(BADGE, TONE_SOFT[tone], TONE_BORDER[tone])} data-status={status}>
      <span className="relative flex size-1.5">
        {status === "expiring" ? (
          <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-70", TONE_DOT[tone])} />
        ) : null}
        <span className={cn("relative inline-flex size-1.5 rounded-full", TONE_DOT[tone])} />
      </span>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
