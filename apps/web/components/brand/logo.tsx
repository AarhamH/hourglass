import { cn } from "@/lib/utils";

// One continuous stroke: top rim, curved bulbs pinching at the neck, bottom rim.
// The single grain mid-fall is the mark's signature detail.
export const HOURGLASS_PATH =
  "M6 3H18C18 8.5 12.6 10.2 12 12C12.6 13.8 18 15.5 18 21H6C6 15.5 11.4 13.8 12 12C11.4 10.2 6 8.5 6 3Z";

export function HourglassMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("size-6", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <path
        d={HOURGLASS_PATH}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16.4" r="1" className="mark-grain fill-sand" />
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
    <span className={cn("group inline-flex items-center gap-2", className)}>
      <HourglassMark className={markClassName} />
      <span className={cn("font-display text-[1.3rem] leading-none font-semibold tracking-[-0.04em]", wordmarkClassName)}>hourglass</span>
    </span>
  );
}
