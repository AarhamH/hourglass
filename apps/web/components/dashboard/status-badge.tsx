import { STATUS_LABEL, type RightsStatus } from "@hourglass/core";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STYLES: Record<RightsStatus, string> = {
  ok: "bg-go-soft text-go border-go/30",
  expiring: "bg-warn-soft text-warn border-warn/30",
  expired: "bg-stop-soft text-stop border-stop/30",
  unknown: "bg-muted text-muted-foreground border-border",
};

const DOT: Record<RightsStatus, string> = {
  ok: "bg-go",
  expiring: "bg-warn",
  expired: "bg-stop",
  unknown: "bg-muted-foreground",
};

const BADGE = "gap-1.5 rounded-full px-2.5 text-xs font-medium";

export function StatusBadge({ status, confirmed = true }: { status: RightsStatus; confirmed?: boolean }) {
  if (!confirmed)
    return (
      <Badge variant="outline" className={cn(BADGE, "border-dashed text-muted-foreground")}>
        Unconfirmed
      </Badge>
    );
  return (
    <Badge variant="outline" className={cn(BADGE, STYLES[status])} data-status={status}>
      <span className="relative flex size-1.5">
        {status === "expiring" ? (
          <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-70", DOT[status])} />
        ) : null}
        <span className={cn("relative inline-flex size-1.5 rounded-full", DOT[status])} />
      </span>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
