import { cn } from "@/lib/utils";

const NEXT_STEPS = [
  {
    title: "We read the PDF",
    body: "Usage type, channels, dates and exclusivity come out as drafts, each pinned to the sentence it came from.",
  },
  {
    title: "You check each term",
    body: "Compare every draft against its quote and fix anything that's off. Nothing counts until you confirm it.",
  },
  {
    title: "It joins your timeline",
    body: "Confirmed terms show up on the dashboard, with email alerts at 30, 14 and 3 days before they end.",
  },
] as const;

/** What happens after a contract upload, as a numbered list. `compact` hides the step bodies. */
export function NextSteps({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <ol className={cn(compact ? "grid gap-3 sm:grid-cols-3" : "space-y-5", className)}>
      {NEXT_STEPS.map((step, i) => (
        <li key={step.title} className={cn("flex gap-3", !compact && "gap-4")}>
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-iris-soft font-mono text-xs text-iris">
            {i + 1}
          </span>
          <div className="space-y-1">
            <p className="text-sm font-medium">{step.title}</p>
            {compact ? null : <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
