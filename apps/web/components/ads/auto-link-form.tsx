"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/common/submit-button";
import { INITIAL_AUTO_LINK_STATE, type AutoLinkState } from "@/lib/ads/linking";
import type { FormStateAction } from "@/lib/forms";

/** Links every ad to the assets of the creator whose handle it carries. */
export function AutoLinkForm({ action }: { action: FormStateAction<AutoLinkState> }) {
  const [state, formAction] = useActionState(action, INITIAL_AUTO_LINK_STATE);
  return (
    <form action={formAction} className="flex items-center gap-3">
      {state.message ? (
        <p role="status" className={state.ok ? "text-sm text-go" : "text-sm text-stop"}>
          {state.message}
        </p>
      ) : null}
      <SubmitButton variant="outline" pendingLabel="Linking">
        Auto-link by handle
      </SubmitButton>
    </form>
  );
}
