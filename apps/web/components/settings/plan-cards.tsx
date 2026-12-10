"use client";

import { useActionState } from "react";
import { PLANS, type PlanId } from "@hourglass/core";
import { FormAlert } from "@/components/common/form-alert";
import { SubmitButton } from "@/components/common/submit-button";
import type { OrgPlan } from "@/lib/data/plan";
import type { FormAction, FormStateAction } from "@/lib/forms";
import { INITIAL_SETTINGS_STATE, type SettingsActionState } from "@/lib/settings/state";

const PAID: readonly Exclude<PlanId, "free">[] = ["starter", "growth", "agency"];

export type PlanCardsProps = {
  plan: OrgPlan;
  checkoutAction: FormAction;
  portalAction: FormStateAction<SettingsActionState>;
};

/** The three paid plans, with the current one marked and a billing portal button when subscribed. */
export function PlanCards({ plan, checkoutAction, portalAction }: PlanCardsProps) {
  const [portal, portalFormAction] = useActionState(portalAction, INITIAL_SETTINGS_STATE);
  return (
    <section className="flex flex-col gap-4" aria-labelledby="plans-heading">
      <h2 id="plans-heading" className="text-2xl">
        Plan
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {PAID.map((id) => {
          const def = PLANS[id];
          const current = plan.plan === id;
          return (
            <form
              key={id}
              action={checkoutAction}
              className="flex flex-col gap-3 rounded-lg border bg-card p-4"
              aria-current={current ? "true" : undefined}
            >
              <input type="hidden" name="plan" value={id} />
              <div className="flex items-baseline justify-between">
                <h3 className="text-xl">{def.label}</h3>
                {current ? <span className="eyebrow">Current plan</span> : null}
              </div>
              <p className="text-3xl">
                ${def.priceUsd}
                <span className="text-sm text-muted-foreground"> / month</span>
              </p>
              <ul className="flex-1 text-sm text-muted-foreground">
                <li>{def.assetLimit === null ? "Unlimited assets" : `Up to ${def.assetLimit} assets`}</li>
                <li>{def.slack ? "Slack alerts" : "No Slack alerts"}</li>
                <li>{def.renewals ? "Renewal workflow" : "No renewal workflow"}</li>
              </ul>
              <SubmitButton pendingLabel="Redirecting" disabled={current} variant={current ? "outline" : "default"}>
                {current ? "Current" : "Choose"}
              </SubmitButton>
            </form>
          );
        })}
      </div>
      {plan.customerId ? (
        <form action={portalFormAction} className="flex flex-col items-start gap-2">
          {portal.error ? <FormAlert>{portal.error}</FormAlert> : null}
          <SubmitButton variant="outline" pendingLabel="Opening">
            Manage billing
          </SubmitButton>
        </form>
      ) : null}
    </section>
  );
}
