import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";

/** The app's typed Supabase client. Use this instead of `SupabaseClient<Database>`. */
export type Db = SupabaseClient<Database>;
