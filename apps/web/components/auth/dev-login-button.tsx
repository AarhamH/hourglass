"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/common/form-alert";
import { SubmitButton } from "@/components/common/submit-button";
import type { DevLoginState } from "@/lib/auth/action-state";
import type { FormStateAction } from "@/lib/forms";
import { KeyRound } from "lucide-react";

/** One-click sign-in as the local test user. Only rendered when dev auth is enabled. */
export function DevLoginButton({ next, action }: { next: string; action: FormStateAction<DevLoginState> }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form
      action={formAction}
      className="space-y-4 rounded-lg border border-sand/60 bg-card p-5 shadow-[0_12px_30px_-20px_rgb(36_34_58/0.5)]"
    >
      <input type="hidden" name="next" value={next} />
      <div className="flex items-center gap-2">
        <span className="rounded-sm bg-rose-soft px-1.5 py-0.5 text-xs font-medium text-rose">Dev mode</span>
        <span className="text-xs text-muted-foreground">local only</span>
      </div>
      <p className="text-sm text-muted-foreground">Sign in as the local test user. No email needed.</p>
      {state.error ? <FormAlert>{state.error}</FormAlert> : null}
      <SubmitButton pendingLabel="Signing in…" className="h-11 w-full">
        <KeyRound aria-hidden />
        Continue as dev user
      </SubmitButton>
    </form>
  );
}
