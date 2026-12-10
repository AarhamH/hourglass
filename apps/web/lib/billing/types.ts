import type { PlanId } from "@hourglass/core";

export type PaidPlan = Exclude<PlanId, "free">;

export type BillingEvent =
  | {
      type: "subscription_upserted";
      orgId: string | null;
      customerId: string;
      subscriptionId: string;
      plan: PaidPlan | null;
      status: string;
      currentPeriodEnd: string | null;
    }
  | { type: "subscription_deleted"; subscriptionId: string }
  | { type: "ignored" };

export type BillingGateway = {
  createCheckoutSession(input: {
    orgId: string;
    plan: PaidPlan;
    customerId: string | null;
    email: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<{ url: string }>;
  createPortalSession(input: { customerId: string; returnUrl: string }): Promise<{ url: string }>;
  /** Verifies the signature (where applicable) and maps the payload. Throws on an invalid signature. */
  parseWebhook(rawBody: string, signature: string | null): BillingEvent;
};
