import { createClient as createAdminSupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/db/database.types";
import { supabasePublicConfig } from "@/lib/env/public";
import { supabaseServiceRoleKey } from "@/lib/env/server";
import type { Db } from "./types";

/** Request-scoped client that acts as the signed-in user (RLS applies). */
export async function createClient(): Promise<Db> {
  const cookieStore = await cookies();
  const { url, anonKey } = supabasePublicConfig();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // called from a Server Component; the proxy (proxy.ts) refreshes the session
        }
      },
    },
  });
}

/** Service-role client that bypasses RLS. Only for trusted, server-side admin tasks. */
export function createAdminClient(): Db {
  const { url } = supabasePublicConfig();
  return createAdminSupabaseClient<Database>(url, supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
