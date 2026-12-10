// Server-only config. Never import this from a "use client" module.
import { type EnvSource, nonEmpty, readEnv } from "./read";

export function supabaseServiceRoleKey(source: EnvSource = process.env): string {
  return readEnv({ SUPABASE_SERVICE_ROLE_KEY: nonEmpty }, source).SUPABASE_SERVICE_ROLE_KEY;
}

/** Local-only auth bypass. Set by `pnpm dev`; always off in production builds. */
export function isDevAuthEnabled(source: EnvSource = process.env): boolean {
  // Literal `process.env.NODE_ENV` so Next inlines it and production bundles drop the dev path.
  if (process.env.NODE_ENV === "production") return false;
  return source.NODE_ENV !== "production" && source.HOURGLASS_DEV_AUTH === "1";
}

export type ExtractorConfig = { kind: "fixture" } | { kind: "anthropic"; apiKey: string; model: string };

export function extractorConfig(source: EnvSource = process.env): ExtractorConfig {
  const kind = source.EXTRACTOR;
  if (!kind || kind === "fixture") return { kind: "fixture" };
  if (kind === "anthropic") {
    const env = readEnv({ ANTHROPIC_API_KEY: nonEmpty, ANTHROPIC_MODEL: nonEmpty }, source);
    return { kind, apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL };
  }
  throw new Error(`Unknown EXTRACTOR "${kind}" (expected "fixture" or "anthropic")`);
}
