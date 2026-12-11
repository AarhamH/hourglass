import { stagger } from "@/components/common/motion";
import { PaidFeatureNote } from "@/components/common/plan-gate";

/** Shown instead of the per-asset table on plans without the exposure breakdown. */
export function LockedBreakdown({ count }: { count: number }) {
  return (
    <section
      className="grain relative rise overflow-hidden rounded-xl border border-dashed border-sand bg-card p-6"
      style={stagger(2)}
    >
      <p className="font-display text-2xl font-semibold">
        See which {count === 1 ? "ad owes" : `${count} ads owe`} what, and fix {count === 1 ? "it" : "them"} in one
        click.
      </p>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">
        The breakdown lists every asset running past its rights with its creator, the ads it appears in, the bill so far
        and a ready-made renewal. Record each contract&apos;s real fee to replace the estimate.
      </p>
      <div className="mt-4 text-sm">
        <PaidFeatureNote feature="exposure" />
      </div>
    </section>
  );
}
