import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const fileBadge = cva("grid shrink-0 place-items-center bg-rose-soft font-mono font-medium text-rose", {
  variants: {
    size: {
      sm: "h-6 w-5 rounded-[3px] text-[0.5rem]",
      md: "h-12 w-10 rounded-md text-[0.65rem]",
      lg: "h-14 w-11 rounded-md text-xs",
    },
  },
  defaultVariants: { size: "sm" },
});

export type FileBadgeProps = VariantProps<typeof fileBadge> & { label?: string; className?: string };

/** Decorative document-type chip ("PDF") shown next to file names. */
export function FileBadge({ size, label = "PDF", className }: FileBadgeProps) {
  return (
    <span aria-hidden className={cn(fileBadge({ size }), className)}>
      {label}
    </span>
  );
}
