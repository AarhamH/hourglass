"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import { Crown } from "lucide-react";
import { type Feature, FEATURES } from "@hourglass/core";
import { useFeature } from "@/components/common/plan-context";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { featurePlanNames } from "@/lib/plans/paid-features";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** What the speech bubble says: which plans include the feature, and a link to the plans. */
export function PaidFeatureNote({ feature }: { feature: Feature }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-2 font-medium">
        <PaidMark />
        {FEATURES[feature].label} is a paid feature
      </p>
      <p className="text-muted-foreground">Available on the {featurePlanNames(feature)} plans.</p>
      <Link
        href={routes.settings}
        className="group/plans inline-flex items-center gap-1 self-start font-medium text-primary hover:underline"
      >
        See plans
        <span aria-hidden className="transition-transform duration-150 group-hover/plans:translate-x-0.5">
          →
        </span>
      </Link>
    </div>
  );
}

/** The tiny sand crown that marks a paid feature. */
function PaidMark() {
  return (
    <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-sand/25 text-[#a8742a]">
      <Crown className="size-2.5" strokeWidth={2.5} />
    </span>
  );
}

/** The crown mark and speech bubble (on hover, focus or tap) around a locked control. */
function Locked({ feature, className, children }: { feature: Feature; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={120} closeDelay={150}>
      <HoverCardTrigger asChild>
        <span data-paid-feature={feature} className={cn("inline-flex items-center gap-1.5", className)}>
          {children}
          <button
            type="button"
            aria-label={`${FEATURES[feature].label} is a paid feature. See plans.`}
            aria-expanded={open}
            // Taps don't hover, so a tap toggles the bubble too.
            onClick={() => setOpen((o) => !o)}
            className="rounded-full transition-[scale] duration-150 ease-[var(--ease-snap)] outline-none hover:scale-110 focus-visible:ring-4 focus-visible:ring-ring/25 active:scale-95"
          >
            <PaidMark />
          </button>
        </span>
      </HoverCardTrigger>
      <HoverCardContent>
        <PaidFeatureNote feature={feature} />
      </HoverCardContent>
    </HoverCard>
  );
}

/**
 * Gate any control on a plan feature (see `FEATURES` in @hourglass/core). `children` gets `locked` and
 * renders the control enabled or disabled; when locked it also gets the crown mark and a speech bubble
 * linking to the plans. Whether a feature is paid comes only from the registry, so flipping its
 * `minPlan` there updates every gate.
 *
 *   <PlanGate feature="renewals">
 *     {(locked) => (locked ? <span aria-disabled="true">Renew</span> : <Link href={…}>Renew</Link>)}
 *   </PlanGate>
 */
export function PlanGate({
  feature,
  className,
  children,
}: {
  feature: Feature;
  className?: string;
  children: (locked: boolean) => ReactNode;
}) {
  const allowed = useFeature(feature);
  if (allowed) return <>{children(false)}</>;
  return (
    <Locked feature={feature} className={className}>
      {children(true)}
    </Locked>
  );
}
