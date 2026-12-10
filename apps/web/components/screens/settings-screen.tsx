import { PLANS } from "@hourglass/core";
import { PageHeader } from "@/components/common/page-header";
import { PlanCards } from "@/components/settings/plan-cards";
import { SlackWebhookForm } from "@/components/settings/slack-webhook-form";
import type { Settings } from "@/lib/data/settings";
import type { FormAction, FormStateAction } from "@/lib/forms";
import type { SettingsActionState } from "@/lib/settings/state";

export type CheckoutNotice = "success" | "cancel";

export type SettingsScreenProps = {
  settings: Settings;
  notice: CheckoutNotice | null;
  checkoutAction: FormAction;
  portalAction: FormStateAction<SettingsActionState>;
  slackAction: FormStateAction<SettingsActionState>;
};

export function SettingsScreen({ settings, notice, checkoutAction, portalAction, slackAction }: SettingsScreenProps) {
  const { plan, assetCount, slackWebhookUrl } = settings;
  const limit = PLANS[plan.plan].assetLimit;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Settings"
        eyebrow={`${PLANS[plan.plan].label} plan`}
        description={`${assetCount} of ${limit ?? "unlimited"} assets used`}
      />
      {notice === "success" ? (
        <p role="status" className="rounded-md bg-go-soft px-3 py-2 text-sm text-go">
          Thanks. Your plan will update as soon as payment is confirmed.
        </p>
      ) : null}
      {notice === "cancel" ? (
        <p role="status" className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Checkout canceled. Nothing was charged.
        </p>
      ) : null}
      <PlanCards plan={plan} assetCount={assetCount} checkoutAction={checkoutAction} portalAction={portalAction} />
      <SlackWebhookForm plan={plan.plan} initialUrl={slackWebhookUrl} action={slackAction} />
    </div>
  );
}
