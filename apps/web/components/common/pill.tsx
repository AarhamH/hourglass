import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { TONE_SOFT, type Tone } from "./tone";

export type PillProps = ComponentProps<"span"> & { tone: Tone };

/** Small rounded status label. */
export function Pill({ tone, className, ...props }: PillProps) {
  return (
    <span
      className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", TONE_SOFT[tone], className)}
      {...props}
    />
  );
}
