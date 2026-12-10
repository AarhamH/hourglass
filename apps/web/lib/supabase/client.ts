import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/db/database.types";
import { supabasePublicConfig } from "@/lib/env/public";
import type { Db } from "./types";

export function createClient(): Db {
  const { url, anonKey } = supabasePublicConfig();
  return createBrowserClient<Database>(url, anonKey);
}
