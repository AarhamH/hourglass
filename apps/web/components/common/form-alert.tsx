import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CircleAlert } from "lucide-react";

const VARIANT = {
  /** Tinted block, for page- or card-level errors. */
  banner: "flex items-start gap-2 rounded-lg bg-stop-soft px-3 py-2 text-sm text-stop",
  /** Plain red text under a single field. */
  inline: "text-sm text-destructive",
} as const;

export type FormAlertProps = { children: ReactNode; variant?: keyof typeof VARIANT; className?: string };

/** Error message for forms and auth flows. Announced to screen readers. */
export function FormAlert({ children, variant = "banner", className }: FormAlertProps) {
  return (
    <p role="alert" className={cn(VARIANT[variant], className)}>
      {variant === "banner" ? <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> : null}
      <span>{children}</span>
    </p>
  );
}
