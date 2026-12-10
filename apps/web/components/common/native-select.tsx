import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type NativeSelectOption = { value: string; label: string };

export type NativeSelectProps = Omit<ComponentProps<"select">, "children"> & {
  options: readonly NativeSelectOption[];
};

/**
 * A styled `<select>` that submits with plain HTML forms (server actions), unlike the
 * Radix select in `components/ui/select`, which needs client state.
 */
export function NativeSelect({ options, className, ...props }: NativeSelectProps) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm shadow-xs transition-[border-color,box-shadow] duration-150 outline-none hover:border-ring/60 focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25",
        className,
      )}
      {...props}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
