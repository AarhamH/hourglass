"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/common/form-alert";
import { FormField } from "@/components/common/form-field";
import { useFeature } from "@/components/common/plan-context";
import { PlanGate } from "@/components/common/plan-gate";
import { SubmitButton } from "@/components/common/submit-button";
import { Input } from "@/components/ui/input";
import type { FormStateAction } from "@/lib/forms";
import { INITIAL_SETTINGS_STATE, type SettingsActionState } from "@/lib/settings/state";
import { MessageSquare } from "lucide-react";

export type SlackWebhookFormProps = {
  initialUrl: string | null;
  action: FormStateAction<SettingsActionState>;
};

/** Slack incoming-webhook URL for expiry alerts. Leave blank to turn alerts off. */
export function SlackWebhookForm({ initialUrl, action }: SlackWebhookFormProps) {
  const [state, formAction] = useActionState(action, INITIAL_SETTINGS_STATE);
  const allowed = useFeature("slack");
  return (
    <form action={formAction} className="flex flex-col gap-3 surface p-5">
      <FormField
        htmlFor="slackWebhookUrl"
        label={
          <span className="flex items-center gap-2">
            <MessageSquare aria-hidden className="size-4 text-iris" />
            Slack webhook URL
          </span>
        }
      >
        <Input
          id="slackWebhookUrl"
          name="slackWebhookUrl"
          type="url"
          defaultValue={initialUrl ?? ""}
          placeholder="https://hooks.slack.com/services/..."
          disabled={!allowed}
        />
        <p className="text-xs text-muted-foreground">
          Expired-and-running alerts are posted here. Leave blank to turn them off.
        </p>
      </FormField>
      {state.error ? <FormAlert>{state.error}</FormAlert> : null}
      {state.ok ? (
        <p role="status" className="text-sm text-go">
          Saved.
        </p>
      ) : null}
      <div>
        <PlanGate feature="slack">
          {(locked) => (
            <SubmitButton pendingLabel="Saving" disabled={locked}>
              Save
            </SubmitButton>
          )}
        </PlanGate>
      </div>
    </form>
  );
}
