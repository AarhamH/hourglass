"use server";

import { redirect } from "next/navigation";
import type { DevLoginState } from "@/lib/auth/action-state";
import { DEV_USER_EMAIL, DEV_USER_PASSWORD, isDevAuthEnabled } from "@/lib/auth/dev-mode";
import { safeNextPath } from "@/lib/auth/safe-next-path";
import { formText } from "@/lib/forms";
import { DEFAULT_SIGNED_IN_ROUTE } from "@/lib/routes";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function devLogin(_prev: DevLoginState, formData: FormData): Promise<DevLoginState> {
  if (!isDevAuthEnabled()) return { error: "Dev mode is not enabled." };

  // Create the dev user on first use; the on_auth_user_created trigger gives it an org.
  const { error: createError } = await createAdminClient().auth.admin.createUser({
    email: DEV_USER_EMAIL,
    password: DEV_USER_PASSWORD,
    email_confirm: true,
  });
  if (createError && createError.code !== "email_exists") {
    return { error: `Could not create dev user: ${createError.message}` };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: DEV_USER_EMAIL,
    password: DEV_USER_PASSWORD,
  });
  if (error) return { error: `Dev sign-in failed: ${error.message}` };

  redirect(safeNextPath(formText(formData, "next")) ?? DEFAULT_SIGNED_IN_ROUTE);
}
