import type { BillingEvent, BillingGateway, PaidPlan } from "./types";

/** Local-dev gateway: no network, no signature check. Never select it in production. */
export class FixtureGateway implements BillingGateway {
  constructor(private readonly appUrl: string) {}

  createCheckoutSession(input: { plan: PaidPlan }): Promise<{ url: string }> {
    return Promise.resolve({ url: `${this.appUrl}/settings?checkout=fixture&plan=${encodeURIComponent(input.plan)}` });
  }

  createPortalSession(): Promise<{ url: string }> {
    return Promise.resolve({ url: `${this.appUrl}/settings?portal=fixture` });
  }

  parseWebhook(rawBody: string, _signature?: string | null): BillingEvent {
    const parsed = JSON.parse(rawBody) as BillingEvent;
    return parsed;
  }
}
