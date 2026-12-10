"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { HourglassMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type" | "asChild"> & {
  /** Shown with a spinning hourglass while the parent form's action runs. */
  pendingLabel: ReactNode;
};

/** Submit button that disables itself and shows progress while its form is submitting. */
export function SubmitButton({ pendingLabel, children, className, disabled, ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} className={cn(pending && "shimmer", className)} {...props}>
      {pending ? (
        <>
          <HourglassMark className="size-4 animate-spin [animation-duration:1.6s]" /> {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
