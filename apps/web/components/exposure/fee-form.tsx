"use client";

import { useActionState, useId } from "react";
import { FormAlert } from "@/components/common/form-alert";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { Input } from "@/components/ui/input";
import { centsToInput, type FeeActionState, INITIAL_FEE_STATE } from "@/lib/exposure/fees";
import type { FormStateAction } from "@/lib/forms";

export type FeeFormProps = {
  action: FormStateAction<FeeActionState>;
  baseFeeCents: number;
  monthlyRatePercent: number;
  /** Set when editing one term's fee; omitted for the org default. */
  termId?: string;
  submitLabel: string;
};

/** Base fee and monthly usage rate, the two numbers every exposure figure is priced from. */
export function FeeForm({ action, baseFeeCents, monthlyRatePercent, termId, submitLabel }: FeeFormProps) {
  const [state, formAction] = useActionState(action, INITIAL_FEE_STATE);
  const id = useId();
  return (
    <form action={formAction} className="flex flex-col gap-3">
      {termId ? <input type="hidden" name="termId" value={termId} /> : null}
      <div className="flex flex-wrap items-end gap-3">
        <FormField htmlFor={`${id}-base`} label="Base fee ($)" className="w-32">
          <Input
            id={`${id}-base`}
            name="baseFee"
            inputMode="decimal"
            defaultValue={centsToInput(baseFeeCents)}
            required
          />
        </FormField>
        <FormField htmlFor={`${id}-rate`} label="Monthly rate (%)" className="w-32">
          <Input
            id={`${id}-rate`}
            name="monthlyRate"
            inputMode="decimal"
            defaultValue={String(monthlyRatePercent)}
            required
          />
        </FormField>
        <SubmitButton pendingLabel="Saving" variant="outline">
          {submitLabel}
        </SubmitButton>
      </div>
      {state.error ? <FormAlert>{state.error}</FormAlert> : null}
      {state.ok ? (
        <p role="status" className="text-sm text-go">
          Saved.
        </p>
      ) : null}
    </form>
  );
}
