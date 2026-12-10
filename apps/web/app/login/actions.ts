"use server";

import { z } from "zod";
import type { LoginState } from "@/lib/auth/action-state";
import { safeNextPath } from "@/lib/auth/safe-next-path";
import { appUrl } from "@/lib/env/public";
import { formText } from "@/lib/forms";
import { DEFAULT_SIGNED_IN_ROUTE, routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ email: z.email("Enter a valid email address") });

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: formText(formData, "email") });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid email" };
  }
  const next = safeNextPath(formText(formData, "next")) ?? DEFAULT_SIGNED_IN_ROUTE;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${appUrl()}${routes.authCallback}?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { ok: false, error: "Could not send the link. Try again." };
  return { ok: true };
}
