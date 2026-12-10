import type { ReactNode } from "react";
import { SandGlass } from "@/components/brand/sandglass";
import { cn } from "@/lib/utils";

export type EmptyStateProps = {
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
  /** `lg` for a page's primary empty state, `md` inside a section. */
  size?: "md" | "lg";
  className?: string;
};

/** Dashed placeholder with the hourglass, shown when a list has nothing in it yet. */
export function EmptyState({ title, description, action, size = "md", className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "grain relative flex rise flex-col items-center gap-4 overflow-hidden rounded-xl border border-dashed border-sand bg-card px-6 py-16 text-center",
        className,
      )}
    >
      <SandGlass className={cn("text-foreground", size === "lg" ? "h-28" : "h-24")} cycle={6} />
      <p className={cn("font-display font-semibold", size === "lg" ? "text-3xl" : "text-2xl")}>{title}</p>
      <p className={cn("text-sm text-muted-foreground", size === "lg" && "max-w-sm")}>{description}</p>
      {action}
    </div>
  );
}
