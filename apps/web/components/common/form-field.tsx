import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type FormFieldProps = {
  /** id of the control inside, so the label is associated with it. */
  htmlFor: string;
  label: ReactNode;
  children: ReactNode;
  className?: string;
};

/** A labelled form control, stacked vertically. */
export function FormField({ htmlFor, label, children, className }: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
