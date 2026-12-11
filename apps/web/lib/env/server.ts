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

export type ExtractorConfig =
  { kind: "fixture" } | { kind: "queue" } | { kind: "anthropic"; apiKey: string; model: string };

export function extractorConfig(source: EnvSource = process.env): ExtractorConfig {
  const kind = source.EXTRACTOR;
  if (!kind || kind === "fixture") return { kind: "fixture" };
  if (kind === "queue") return { kind: "queue" };
  if (kind === "anthropic") {
    const env = readEnv({ ANTHROPIC_API_KEY: nonEmpty, ANTHROPIC_MODEL: nonEmpty }, source);
    return { kind, apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL };
  }
  throw new Error(`Unknown EXTRACTOR "${kind}" (expected "fixture", "anthropic" or "queue")`);
}

export type BillingConfig =
  | { kind: "fixture" }
  | {
      kind: "stripe";
      secretKey: string;
      webhookSecret: string;
      prices: Record<"starter" | "growth" | "agency", string>;
    };

export function billingConfig(source: EnvSource = process.env): BillingConfig {
  const kind = source.BILLING;
  if (!kind || kind === "fixture") return { kind: "fixture" };
  if (kind === "stripe") {
    const env = readEnv(
      {
        STRIPE_SECRET_KEY: nonEmpty,
        STRIPE_WEBHOOK_SECRET: nonEmpty,
        STRIPE_PRICE_STARTER: nonEmpty,
        STRIPE_PRICE_GROWTH: nonEmpty,
        STRIPE_PRICE_AGENCY: nonEmpty,
      },
      source,
    );
    return {
      kind,
      secretKey: env.STRIPE_SECRET_KEY,
      webhookSecret: env.STRIPE_WEBHOOK_SECRET,
      prices: {
        starter: env.STRIPE_PRICE_STARTER,
        growth: env.STRIPE_PRICE_GROWTH,
        agency: env.STRIPE_PRICE_AGENCY,
      },
    };
  }
  throw new Error(`Unknown BILLING "${kind}" (expected "fixture" or "stripe")`);
}
