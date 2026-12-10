import { stagger } from "@/components/common/motion";
import { cn } from "@/lib/utils";

/** Bar showing how many of a contract's terms a person has confirmed. */
export function ReviewProgress({ total, confirmed }: { total: number; confirmed: number }) {
  if (total === 0) return null;
  const done = confirmed === total;
  return (
    <div className="flex rise items-center gap-4" style={stagger(1)}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full meter-fill rounded-full", done ? "bg-go" : "bg-iris")}
          style={{ width: `${(confirmed / total) * 100}%` }}
        />
      </div>
      <p className="shrink-0 text-sm text-muted-foreground tabular-nums">
        {confirmed} of {total} confirmed
      </p>
    </div>
  );
}
