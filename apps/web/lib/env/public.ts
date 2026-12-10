// Config that is safe in the browser bundle. Next only inlines `process.env.NEXT_PUBLIC_*`
// when each key is written out literally, so do not refactor these into a loop.
import { z } from "zod";
import { nonEmpty, readEnv } from "./read";

export type SupabasePublicConfig = { url: string; anonKey: string };

export function supabasePublicConfig(): SupabasePublicConfig {
  const env = readEnv(
    { NEXT_PUBLIC_SUPABASE_URL: z.url(), NEXT_PUBLIC_SUPABASE_ANON_KEY: nonEmpty },
    {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
  );
  return { url: env.NEXT_PUBLIC_SUPABASE_URL, anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY };
}

/** Absolute origin of the web app, without a trailing slash. */
export function appUrl(): string {
  const env = readEnv({ NEXT_PUBLIC_APP_URL: z.url() }, { NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL });
  return env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
}
