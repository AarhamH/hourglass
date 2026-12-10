import { cn } from "@/lib/utils";

/** Decorative arrow that slides right when its `group` parent is hovered. */
export function NudgeArrow({ className, children = "→" }: { className?: string; children?: string }) {
  return (
    <span aria-hidden className={cn("transition-transform duration-200 group-hover:translate-x-1", className)}>
      {children}
    </span>
  );
}
