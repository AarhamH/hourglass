import { cn } from "@/lib/utils";

// Two open strokes that interlock into an hourglass: each one runs from a gap in
// one rim, down a wall that pinches at the neck, and along the opposite rim.
// The gaps sit diagonally opposite, so the mark reads as one glass with a turn in it.
export const HOURGLASS_PATHS = [
  "M8.1 3.5H5.7L10.5 11.1Q11 12 10.5 12.9L5.7 20.5H14.8",
  "M9.4 3.5H18.3L13.5 11.1Q13 12 13.5 12.9L18.3 20.5H16.1",
] as const;

// Sand still in the top bulb, apex resting just above the neck.
const TOP_SAND_PATH = "M9.3 6.8H14.7L12.2 10.6Q12 10.9 11.8 10.6Z";

export function HourglassMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("mark-glass size-6", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      {HOURGLASS_PATHS.map((d) => (
        <path key={d} d={d} stroke="currentColor" strokeWidth={1.35} strokeLinejoin="round" strokeLinecap="butt" />
      ))}
      <path d={TOP_SAND_PATH} className="mark-sand fill-sand" />
      <circle cx="12" cy="14.5" r="0.65" className="mark-grain fill-sand" />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
  wordmarkClassName,
}: {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("group inline-flex items-center gap-1", className)}>
      <HourglassMark className={markClassName} />
      <span
        className={cn("font-display text-[1.3rem] leading-none font-semibold tracking-[-0.04em]", wordmarkClassName)}
      >
        hourglass
      </span>
    </span>
  );
}
