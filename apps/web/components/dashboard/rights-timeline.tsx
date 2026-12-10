import { WINDOW, placeItems, xFor, type TimelineItem } from "@/lib/dashboard/timeline";
import { stagger } from "@/components/common/motion";
import { STATUS_TONE, TONE_DOT } from "@/components/common/tone";
import { cn } from "@/lib/utils";

const MARKS = [
  { d: 30, label: "30 days" },
  { d: 60, label: "60 days" },
  { d: 90, label: "90 days" },
];

/** Licence end dates across the next 90 days (and the last two weeks), one marker per term. */
export function RightsTimeline({ items, className }: { items: TimelineItem[]; className?: string }) {
  const placed = placeItems(items);
  const today = xFor(0);
  const earlier = items.filter((i) => i.daysLeft < -WINDOW.past).length;
  const later = items.filter((i) => i.daysLeft > WINDOW.future).length;
  return (
    <div className={cn("relative", className)}>
      <div className="relative h-24">
        {/* expiring window */}
        <div
          aria-hidden
          className="absolute inset-y-0 bg-warn-soft/35"
          style={{ left: `${today}%`, width: `${xFor(30) - today}%` }}
        />
        {/* past */}
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(135deg,transparent_0_5px,rgb(36_34_58/0.05)_5px_6px)]"
          style={{ width: `${today}%` }}
        />
        {/* weekly ticks */}
        {Array.from({ length: Math.floor((WINDOW.past + WINDOW.future) / 7) + 1 }, (_, i) => {
          const d = -WINDOW.past + i * 7;
          return (
            <span
              key={d}
              aria-hidden
              className="absolute bottom-0 h-1.5 w-px bg-foreground/20"
              style={{ left: `${xFor(d)}%` }}
            />
          );
        })}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-foreground/25" />
        <span aria-hidden className="absolute inset-y-0 w-px bg-iris" style={{ left: `${today}%` }} />
        <span
          aria-hidden
          className="absolute top-0 -translate-x-1/2 rounded-full bg-iris px-2 py-0.5 font-mono text-[0.6rem] tracking-wide text-white uppercase"
          style={{ left: `${today}%` }}
        >
          Today
        </span>

        <ul>
          {placed.map((p, i) => (
            <li
              key={p.id}
              className="group absolute -translate-x-1/2"
              style={{ left: `${p.x}%`, bottom: `${18 + p.lane * 24}px` }}
            >
              <span
                className={cn(
                  "land block size-2.5 rounded-full ring-2 ring-card transition-transform duration-200 group-hover:scale-150",
                  p.status === "expiring" && "shadow-[0_0_0_4px_rgb(164_106_20/0.15)]",
                  p.status === "expired" && "shadow-[0_0_0_4px_rgb(176_70_90/0.15)]",
                  TONE_DOT[STATUS_TONE[p.status]],
                  p.clamped && "opacity-50",
                )}
                style={stagger(i)}
              />
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 translate-y-1 rounded-md bg-night px-2.5 py-1.5 text-xs whitespace-nowrap text-night-foreground opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100"
              >
                <span className="font-medium">{p.label}</span>
                <span className="ml-2 font-mono text-night-foreground/70">
                  {p.daysLeft < 0 ? `${-p.daysLeft}d ago` : p.daysLeft === 0 ? "today" : `in ${p.daysLeft}d`}
                </span>
              </span>
              <span className="sr-only">
                {p.label}: {p.daysLeft < 0 ? `ended ${-p.daysLeft} days ago` : `ends in ${p.daysLeft} days`}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative mt-2 h-4 font-mono text-[0.68rem] text-muted-foreground">
        {earlier > 0 ? <span className="absolute left-0 whitespace-nowrap">← {earlier} earlier</span> : null}
        {MARKS.map((m) => (
          <span
            key={m.d}
            className={cn("absolute -translate-x-1/2 whitespace-nowrap", m.d === 90 && "-translate-x-full")}
            style={{ left: `${xFor(m.d)}%` }}
          >
            {m.d === 90 && later > 0 ? `90 days · ${later} later →` : m.label}
          </span>
        ))}
      </div>
    </div>
  );
}
