import { STATUS_LABEL, type RightsStatus } from "@hourglass/core";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STYLES: Record<RightsStatus, string> = {
  ok: "bg-green-100 text-green-800 border-green-300",
  expiring: "bg-amber-100 text-amber-900 border-amber-300",
  expired: "bg-red-100 text-red-800 border-red-300",
  unknown: "bg-gray-100 text-gray-700 border-gray-300",
};

export function StatusBadge({ status, confirmed = true }: { status: RightsStatus; confirmed?: boolean }) {
  if (!confirmed) return <Badge variant="outline">Unconfirmed</Badge>;
  return (
    <Badge variant="outline" className={cn(STYLES[status])} data-status={status}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
