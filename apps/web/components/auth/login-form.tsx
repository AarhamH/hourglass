"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/common/form-alert";
import type { LoginState } from "@/lib/auth/action-state";
import type { FormStateAction } from "@/lib/forms";

/** Magic-link sign-in. Replaces itself with a confirmation once the link is sent. */
export function LoginForm({ next, action }: { next: string; action: FormStateAction<LoginState> }) {
  const [state, formAction, pending] = useActionState(action, { ok: false });
  if (state.ok) return <p className="text-sm">Check your email for a sign-in link.</p>;
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className="eyebrow">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        className="h-10 rounded-md border border-input bg-card px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
      {state.error ? <FormAlert variant="inline">{state.error}</FormAlert> : null}
      <button
        type="submit"
        disabled={pending}
        className="h-10 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Send magic link
      </button>
    </form>
  );
}
