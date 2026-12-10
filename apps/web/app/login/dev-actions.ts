"use server";

import { createClient as createAdminClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/safe-next-path";
import { DEV_USER_EMAIL, DEV_USER_PASSWORD, isDevAuthEnabled } from "@/lib/auth/dev-mode";

export type DevLoginState = { error?: string };

export async function devLogin(_prev: DevLoginState, formData: FormData): Promise<DevLoginState> {
  if (!isDevAuthEnabled()) return { error: "Dev mode is not enabled." };

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  // Create the dev user on first use; the on_auth_user_created trigger gives it an org.
  const { error: createError } = await admin.auth.admin.createUser({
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

  redirect(safeNextPath(formData.get("next")?.toString()) ?? "/dashboard");
}
