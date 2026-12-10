import Stripe from "stripe";
import { appUrl } from "@/lib/env/public";
import { billingConfig } from "@/lib/env/server";
import { FixtureGateway } from "./fixture";
import { StripeGateway } from "./stripe";
import type { BillingGateway } from "./types";

export type * from "./types";

/** Builds the configured gateway (see `billingConfig`). */
export function getBillingGateway(): BillingGateway {
  const config = billingConfig();
  switch (config.kind) {
    case "fixture":
      return new FixtureGateway(appUrl());
    case "stripe":
      return new StripeGateway(new Stripe(config.secretKey), config.webhookSecret, config.prices);
  }
}
