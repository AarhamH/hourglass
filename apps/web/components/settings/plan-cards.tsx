"use client";

import { useActionState } from "react";
import { FEATURE_KEYS, FEATURES, PLANS, type PlanId, planAllows } from "@hourglass/core";
import { FormAlert } from "@/components/common/form-alert";
import { stagger } from "@/components/common/motion";
import { SubmitButton } from "@/components/common/submit-button";
import type { OrgPlan } from "@/lib/data/plan";
import type { FormAction, FormStateAction } from "@/lib/forms";
import { INITIAL_SETTINGS_STATE, type SettingsActionState } from "@/lib/settings/state";
import { cn } from "@/lib/utils";
import { Check, CreditCard, Gem, Minus } from "lucide-react";

type PaidPlan = Exclude<PlanId, "free">;

const PAID: readonly PaidPlan[] = ["starter", "growth", "agency"];

/** The plan we steer people towards; it gets the dark, featured card. */
const FEATURED: PaidPlan = "growth";

const TAGLINES: Record<PaidPlan, string> = {
  starter: "For a handful of creators and a single brand.",
  growth: "For brands running paid creator ads every week.",
  agency: "For agencies tracking rights across many brands.",
};

export type PlanCardsProps = {
  plan: OrgPlan;
  /** Assets the org tracks today, shown against each plan's limit. */
  assetCount: number;
  checkoutAction: FormAction;
  portalAction: FormStateAction<SettingsActionState>;
};

/** The three paid plans, with the current one marked and a billing portal button when subscribed. */
export function PlanCards({ plan, assetCount, checkoutAction, portalAction }: PlanCardsProps) {
  const [portal, portalFormAction] = useActionState(portalAction, INITIAL_SETTINGS_STATE);
  return (
    <section className="flex flex-col gap-4" aria-labelledby="plans-heading">
      <h2 id="plans-heading" className="flex items-center gap-2 text-2xl">
        <Gem aria-hidden className="size-5 text-iris" />
        Plan
      </h2>
      <div className="grid items-stretch gap-4 md:grid-cols-3">
        {PAID.map((id, i) => (
          <PlanCard
            key={id}
            id={id}
            index={i}
            current={plan.plan === id}
            featured={id === FEATURED}
            assetCount={assetCount}
            action={checkoutAction}
          />
        ))}
      </div>
      {plan.customerId ? (
        <form action={portalFormAction} className="flex flex-col items-start gap-2">
          {portal.error ? <FormAlert>{portal.error}</FormAlert> : null}
          <SubmitButton variant="outline" pendingLabel="Opening">
            <CreditCard aria-hidden />
            Manage billing
          </SubmitButton>
        </form>
      ) : null}
    </section>
  );
}

function PlanCard({
  id,
  index,
  current,
  featured,
  assetCount,
  action,
}: {
  id: PaidPlan;
  index: number;
  current: boolean;
  featured: boolean;
  assetCount: number;
  action: FormAction;
}) {
  const def = PLANS[id];
  const features = [
    { label: def.assetLimit === null ? "Unlimited assets" : `Up to ${def.assetLimit} assets`, on: true },
    { label: "Expiry alerts and weekly digest", on: true },
    // Every gated feature in the core registry, so a new or re-priced feature shows up here on its own.
    ...FEATURE_KEYS.map((f) => ({ label: FEATURES[f].label, on: planAllows(id, f) })),
  ];
  return (
    <form
      action={action}
      aria-current={current ? "true" : undefined}
      style={stagger(index + 1)}
      className={cn(
        "group/plan relative flex rise flex-col gap-5 overflow-hidden p-6",
        featured
          ? [
              "grain rounded-[0.875rem] border border-white/10 bg-night text-night-foreground",
              "shadow-[0_1px_2px_rgb(36_34_58/0.2),0_18px_40px_-18px_rgb(39_36_67/0.7)]",
              "transition-[translate,box-shadow] duration-200 ease-[var(--ease-snap)] hover:-translate-y-0.5",
              "hover:shadow-[0_1px_2px_rgb(36_34_58/0.2),0_24px_48px_-18px_rgb(39_36_67/0.8)]",
              current && "ring-2 ring-sand/70",
            ]
          : ["surface", current ? "surface-selected" : "surface-interactive"],
      )}
    >
      {featured ? (
        // Sand glow pooling at the top of the featured card; brightens on hover.
        <span
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[130%] -translate-x-1/2 rounded-[50%] bg-sand/25 opacity-70 blur-3xl transition-opacity duration-300 group-hover/plan:opacity-100"
        />
      ) : null}
      <input type="hidden" name="plan" value={id} />

      <div className="relative flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-xl">
            {def.label}
            <TierGrains tier={index + 1} featured={featured} />
          </h3>
          {current ? <Tag featured={featured}>Current</Tag> : featured ? <Tag featured>Recommended</Tag> : null}
        </div>
        {/* Two lines tall so prices line up across cards whatever the tagline length. */}
        <p className={cn("min-h-10 text-sm", featured ? "text-night-foreground/70" : "text-muted-foreground")}>
          {TAGLINES[id]}
        </p>
      </div>

      <p className="relative flex items-start font-display leading-none font-semibold tracking-[-0.04em]">
        <span className="mt-1 text-xl">$</span>
        <span className="text-5xl tabular-nums">{def.priceUsd}</span>
        <span
          className={cn(
            "ml-1.5 self-end pb-1 font-sans text-sm font-normal tracking-normal",
            featured ? "text-night-foreground/60" : "text-muted-foreground",
          )}
        >
          / month
        </span>
      </p>

      <UsageMeter count={assetCount} limit={def.assetLimit} featured={featured} />

      <ul className="relative flex flex-1 flex-col gap-2 text-sm">
        {features.map((f) => (
          <li
            key={f.label}
            className={cn(
              "flex items-center gap-2.5",
              !f.on && (featured ? "text-night-foreground/45" : "text-muted-foreground/70"),
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full",
                f.on
                  ? featured
                    ? "bg-sand/20 text-sand"
                    : "bg-go-soft text-go"
                  : featured
                    ? "bg-white/5"
                    : "bg-muted",
              )}
            >
              {f.on ? <Check className="size-3" strokeWidth={3} /> : <Minus className="size-3" />}
            </span>
            <span>
              {f.label}
              {f.on ? null : <span className="sr-only"> (not included)</span>}
            </span>
          </li>
        ))}
      </ul>

      <SubmitButton
        pendingLabel="Redirecting"
        disabled={current}
        variant={current ? "outline" : "default"}
        className={cn(
          "relative w-full",
          featured &&
            !current &&
            "bg-sand text-night hover:bg-[#f0c27f] hover:shadow-[0_6px_18px_-6px_rgb(232_181_106/0.7)]",
          featured && current && "border-white/15 bg-white/5 text-night-foreground",
        )}
      >
        {current ? "Your current plan" : `Choose ${def.label}`}
      </SubmitButton>
    </form>
  );
}

function Tag({ featured, children }: { featured: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
        featured ? "bg-sand text-night" : "bg-iris-soft text-iris",
      )}
    >
      {children}
    </span>
  );
}

/** One to three sand grains marking the tier, echoing the dashboard's sand meters. */
function TierGrains({ tier, featured }: { tier: number; featured: boolean }) {
  return (
    <span aria-hidden className="flex items-center gap-[3px]">
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={cn("size-1.5 rounded-full", n <= tier ? "bg-sand" : featured ? "bg-white/15" : "bg-foreground/10")}
        />
      ))}
    </span>
  );
}

/** The org's current asset count against this plan's limit. */
function UsageMeter({ count, limit, featured }: { count: number; limit: number | null; featured: boolean }) {
  const share = limit === null ? null : Math.min(1, count / limit);
  const over = limit !== null && count > limit;
  return (
    <div className="relative flex flex-col gap-1.5">
      <div
        className={cn("flex justify-between text-xs", featured ? "text-night-foreground/60" : "text-muted-foreground")}
      >
        <span>Your assets</span>
        <span className={cn("font-mono tabular-nums", over && "text-stop")}>
          {count} / {limit ?? "∞"}
        </span>
      </div>
      <div
        className={cn("h-1.5 overflow-hidden rounded-full", featured ? "bg-white/10" : "bg-foreground/[0.07]")}
        role="meter"
        aria-label="Assets used on this plan"
        aria-valuemin={0}
        aria-valuemax={limit ?? count}
        aria-valuenow={count}
      >
        <div
          className={cn("h-full meter-fill rounded-full", over ? "bg-stop" : featured ? "bg-sand" : "bg-iris")}
          // Unlimited plans show a thin sliver so the track never reads as empty.
          style={{ width: share === null ? "4%" : `${Math.max(share * 100, count > 0 ? 3 : 0)}%` }}
        />
      </div>
    </div>
  );
}
