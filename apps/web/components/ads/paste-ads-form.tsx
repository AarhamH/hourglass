"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/common/form-alert";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { INITIAL_PASTE_STATE, type PasteAdsState } from "@/lib/ads/paste";
import type { FormStateAction } from "@/lib/forms";
import { ListPlus } from "lucide-react";

/** Paste one ad per line; line errors come back next to the box while good lines are saved. */
export function PasteAdsForm({ action }: { action: FormStateAction<PasteAdsState> }) {
  const [state, formAction] = useActionState(action, INITIAL_PASTE_STATE);
  return (
    <form action={formAction} className="flex flex-col gap-3 surface p-5">
      <FormField htmlFor="ads" label="Paste ads">
        <Textarea
          id="ads"
          name="ads"
          rows={5}
          placeholder="123456789, 987654321, @creator, Summer hook"
          className="font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          One ad per line: ad ID, creative ID, partnership handle, name. Separate with commas or tabs. Only the ad ID is
          required. Pasting an existing ad ID updates it.
        </p>
      </FormField>
      {state.message ? <FormAlert>{state.message}</FormAlert> : null}
      {state.errors.length > 0 ? (
        <FormAlert>
          <ul>
            {state.errors.map((e) => (
              <li key={`${e.line}-${e.message}`}>
                Line {e.line}: {e.message}
              </li>
            ))}
          </ul>
        </FormAlert>
      ) : null}
      {state.ok ? (
        <p role="status" className="text-sm text-go">
          Saved {state.saved} {state.saved === 1 ? "ad" : "ads"}.
        </p>
      ) : null}
      <div>
        <SubmitButton pendingLabel="Saving">
          <ListPlus aria-hidden />
          Save ads
        </SubmitButton>
      </div>
    </form>
  );
}
