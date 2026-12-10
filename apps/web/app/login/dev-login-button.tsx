"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { HourglassMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { devLogin, type DevLoginState } from "./dev-actions";

export function DevLoginButton({ next }: { next: string }) {
  const [state, action, pending] = useActionState<DevLoginState, FormData>(devLogin, {});
  return (
    <form action={action} className="space-y-4 rounded-lg border border-sand/60 bg-card p-5 shadow-[0_12px_30px_-20px_rgb(36_34_58/0.5)]">
      <input type="hidden" name="next" value={next} />
      <div className="flex items-center gap-2">
        <span className="rounded-sm bg-rose-soft px-1.5 py-0.5 text-xs font-medium text-rose">
          Dev mode
        </span>
        <span className="text-xs text-muted-foreground">local only</span>
      </div>
      <p className="text-sm text-muted-foreground">Sign in as the local test user. No email needed.</p>
      {state.error && (
        <p role="alert" className="rounded-md bg-stop-soft px-3 py-2 text-sm text-stop">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className={cn("h-11 w-full", pending && "shimmer")}>
        {pending ? (
          <>
            <HourglassMark className="size-4 animate-spin [animation-duration:1.6s]" /> Signing in…
          </>
        ) : (
          "Continue as dev user"
        )}
      </Button>
    </form>
  );
}
