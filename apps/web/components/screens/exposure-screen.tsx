import { EmptyState } from "@/components/common/empty-state";
import { stagger } from "@/components/common/motion";
import { PageHeader } from "@/components/common/page-header";
import { SECTION_ICONS } from "@/components/common/section-icons";
import { ExposureSummary } from "@/components/exposure/exposure-summary";
import { ExposureTable } from "@/components/exposure/exposure-table";
import { FeeForm } from "@/components/exposure/fee-form";
import { LockedBreakdown } from "@/components/exposure/locked-breakdown";
import { UpcomingList } from "@/components/exposure/upcoming-list";
import type { ExposureView } from "@/lib/data/exposure";
import type { FeeActionState } from "@/lib/exposure/fees";
import type { FormStateAction } from "@/lib/forms";

export type ExposureScreenProps = {
  view: ExposureView;
  /** Whether the org's plan includes the per-asset breakdown. */
  allowed: boolean;
  saveDefaultFees: FormStateAction<FeeActionState>;
  saveTermFees: FormStateAction<FeeActionState>;
};

export function ExposureScreen({ view, allowed, saveDefaultFees, saveTermFees }: ExposureScreenProps) {
  const { items, upcoming } = view;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Exposure"
        icon={<SECTION_ICONS.exposure />}
        eyebrow="What running past your rights is costing you"
        description="Creators can bill for every day an ad runs after its licence ends. This is that bill, estimated from each contract's fee."
      />
      <ExposureSummary
        totalCents={view.totalCents}
        dailyCents={view.dailyCents}
        count={items.length}
        upcomingCount={upcoming.length}
        estimatedCount={view.estimatedCount}
      />
      {items.length > 0 ? (
        allowed ? (
          <ExposureTable items={items} saveTermFees={saveTermFees} />
        ) : (
          <LockedBreakdown count={items.length} />
        )
      ) : (
        <EmptyState
          title="You're in the clear."
          description="No running ad is linked to an asset whose rights have ended."
        />
      )}
      {allowed && upcoming.length > 0 ? <UpcomingList items={upcoming} /> : null}
      <section className="rise surface p-5" style={stagger(4)}>
        <h2 className="text-base tracking-tight">Default fee</h2>
        <p className="mt-1 mb-4 max-w-prose text-sm text-muted-foreground">
          Used for any contract without its own fee. Creators typically charge 25–50% of the base fee per month for paid
          usage and whitelisting.
        </p>
        <FeeForm
          action={saveDefaultFees}
          baseFeeCents={view.defaults.baseFeeCents}
          monthlyRatePercent={view.defaults.monthlyRatePercent}
          submitLabel="Save default"
        />
      </section>
    </div>
  );
}
