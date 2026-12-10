"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { ok: false });
  if (state.ok) return <p className="text-sm">Check your email for a sign-in link.</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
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
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="h-10 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
        Send magic link
      </button>
    </form>
  );
}
