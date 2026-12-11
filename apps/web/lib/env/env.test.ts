import { afterEach, describe, expect, it, vi } from "vitest";
import { appUrl, supabasePublicConfig } from "./public";
import { billingConfig, extractorConfig, isDevAuthEnabled, supabaseServiceRoleKey } from "./server";

describe("env", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reads the public Supabase config", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    expect(supabasePublicConfig()).toEqual({ url: "http://127.0.0.1:54321", anonKey: "anon" });
  });

  it("names every missing key in one error", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(() => supabasePublicConfig()).toThrow(/NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  });

  it("strips the trailing slash from the app url", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000/");
    expect(appUrl()).toBe("http://localhost:3000");
  });

  it("requires the service role key", () => {
    expect(() => supabaseServiceRoleKey({})).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(supabaseServiceRoleKey({ SUPABASE_SERVICE_ROLE_KEY: "k" })).toBe("k");
  });

  it("gates dev auth on the flag and non-production", () => {
    expect(isDevAuthEnabled({ NODE_ENV: "development", HOURGLASS_DEV_AUTH: "1" })).toBe(true);
    expect(isDevAuthEnabled({ NODE_ENV: "development", HOURGLASS_DEV_AUTH: "0" })).toBe(false);
    expect(isDevAuthEnabled({ NODE_ENV: "production", HOURGLASS_DEV_AUTH: "1" })).toBe(false);
  });

  it("builds a discriminated extractor config", () => {
    expect(extractorConfig({})).toEqual({ kind: "fixture" });
    expect(extractorConfig({ EXTRACTOR: "anthropic", ANTHROPIC_API_KEY: "k", ANTHROPIC_MODEL: "m" })).toEqual({
      kind: "anthropic",
      apiKey: "k",
      model: "m",
    });
    expect(extractorConfig({ EXTRACTOR: "queue" })).toEqual({ kind: "queue" });
    expect(() => extractorConfig({ EXTRACTOR: "openai" })).toThrow(/Unknown EXTRACTOR/);
  });

  it("builds a discriminated billing config", () => {
    expect(billingConfig({})).toEqual({ kind: "fixture" });
    expect(() => billingConfig({ BILLING: "stripe" })).toThrow(/STRIPE_SECRET_KEY/);
    expect(() => billingConfig({ BILLING: "paypal" })).toThrow(/Unknown BILLING/);
    expect(
      billingConfig({
        BILLING: "stripe",
        STRIPE_SECRET_KEY: "sk",
        STRIPE_WEBHOOK_SECRET: "wh",
        STRIPE_PRICE_STARTER: "p1",
        STRIPE_PRICE_GROWTH: "p2",
        STRIPE_PRICE_AGENCY: "p3",
      }),
    ).toEqual({
      kind: "stripe",
      secretKey: "sk",
      webhookSecret: "wh",
      prices: { starter: "p1", growth: "p2", agency: "p3" },
    });
  });
});
