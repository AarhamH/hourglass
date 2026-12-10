"use client";

import { useActionState } from "react";
import { planAllows, type PlanId } from "@hourglass/core";
import { FormAlert } from "@/components/common/form-alert";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { Input } from "@/components/ui/input";
import type { FormStateAction } from "@/lib/forms";
import { INITIAL_SETTINGS_STATE, type SettingsActionState } from "@/lib/settings/state";

export type SlackWebhookFormProps = {
  plan: PlanId;
  initialUrl: string | null;
  action: FormStateAction<SettingsActionState>;
};

/** Slack incoming-webhook URL for expiry alerts. Leave blank to turn alerts off. */
export function SlackWebhookForm({ plan, initialUrl, action }: SlackWebhookFormProps) {
  const [state, formAction] = useActionState(action, INITIAL_SETTINGS_STATE);
  const allowed = planAllows(plan, "slack");
  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <FormField htmlFor="slackWebhookUrl" label="Slack webhook URL">
        <Input
          id="slackWebhookUrl"
          name="slackWebhookUrl"
          type="url"
          defaultValue={initialUrl ?? ""}
          placeholder="https://hooks.slack.com/services/..."
          disabled={!allowed}
        />
        <p className="text-xs text-muted-foreground">
          {allowed
            ? "Expired-and-running alerts are posted here. Leave blank to turn them off."
            : "Slack alerts are available on the Growth and Agency plans. Upgrade to enable them."}
        </p>
      </FormField>
      {state.error ? <FormAlert>{state.error}</FormAlert> : null}
      {state.ok ? (
        <p role="status" className="text-sm text-go">
          Saved.
        </p>
      ) : null}
      <div>
        <SubmitButton pendingLabel="Saving" disabled={!allowed}>
          Save
        </SubmitButton>
      </div>
    </form>
  );
}
