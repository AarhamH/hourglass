import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const pageHeader = cva("flex rise flex-wrap items-end justify-between", {
  variants: {
    variant: {
      default: "gap-4",
      /** Top-level overview pages: ruled off from the content below, larger lead text. */
      hero: "gap-x-8 gap-y-6 border-b pb-8",
    },
  },
  defaultVariants: { variant: "default" },
});

export type PageHeaderProps = VariantProps<typeof pageHeader> & {
  title: ReactNode;
  /** Optional icon element (e.g. `<Upload />`) shown in a tile beside the title. */
  icon?: ReactNode;
  /** Small line above the title (counts, breadcrumbs, dates). */
  eyebrow?: ReactNode;
  description?: ReactNode;
  /** Right-aligned content: buttons, forms, summary cards. */
  actions?: ReactNode;
  className?: string;
};

/** The title block at the top of every signed-in page. */
export function PageHeader({ title, icon, eyebrow, description, actions, variant, className }: PageHeaderProps) {
  return (
    <header className={cn(pageHeader({ variant }), className)}>
      <div className={variant === "hero" ? "space-y-3" : "space-y-2"}>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="flex items-center gap-4 text-5xl">
          {icon ? (
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-2xl bg-iris-soft text-iris shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] [&_svg]:size-6 [&_svg]:stroke-[1.75]"
            >
              {icon}
            </span>
          ) : null}
          {title}
        </h1>
        {description ? (
          <p className={cn("max-w-xl text-muted-foreground", variant === "hero" && "text-lg")}>{description}</p>
        ) : null}
      </div>
      {actions}
    </header>
  );
}
