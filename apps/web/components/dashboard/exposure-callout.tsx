import Link from "next/link";
import { CircleDollarSign } from "lucide-react";
import { formatUsd } from "@hourglass/core";
import { stagger } from "@/components/common/motion";
import { routes } from "@/lib/routes";

export type ExposureCalloutProps = { totalCents: number; dailyCents: number; count: number };

/** Dashboard banner with the running bill for ads past their rights. Renders nothing when there is none. */
export function ExposureCallout({ totalCents, dailyCents, count }: ExposureCalloutProps) {
  if (count === 0) return null;
  return (
    <Link
      href={routes.exposure}
      className="group flex rise flex-wrap items-center justify-between gap-4 rounded-xl border border-stop/30 bg-stop-soft px-5 py-4 transition-colors hover:border-stop/60"
      style={stagger(1)}
    >
      <div className="flex items-center gap-3">
        <CircleDollarSign aria-hidden className="size-6 shrink-0 text-stop" />
        <p className="text-sm">
          <span className="font-display text-2xl font-semibold text-stop tabular-nums">{formatUsd(totalCents)}</span>{" "}
          <span className="text-foreground">
            estimated owed on {count} {count === 1 ? "asset" : "assets"} running past {count === 1 ? "its" : "their"}{" "}
            rights, growing {formatUsd(dailyCents)} a day.
          </span>
        </p>
      </div>
      <span className="text-sm font-medium text-stop">
        See exposure
        <span aria-hidden className="ml-1 inline-block transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}
