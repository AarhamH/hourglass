import { cache } from "react";
import { type CurrentOrg, getCurrentOrg } from "@/lib/auth/current-org";
import { createClient } from "@/lib/supabase/server";
import type { Db } from "@/lib/supabase/types";

/** The signed-in user's Supabase client and org, the input to every data loader. */
export type Session = CurrentOrg & { supabase: Db };

/**
 * Resolves the session once per request. The layout and the page both call this,
 * and `cache` makes them share one auth + membership lookup instead of two.
 */
export const getSession = cache(async (): Promise<Session> => {
  const supabase = await createClient();
  const org = await getCurrentOrg(supabase);
  return { ...org, supabase };
});
