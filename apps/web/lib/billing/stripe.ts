import type Stripe from "stripe";
import type { BillingEvent, BillingGateway, PaidPlan } from "./types";

/** The slice of the Stripe SDK we use; tests pass a stub. */
export type StripeClient = {
  checkout: { sessions: { create(params: Stripe.Checkout.SessionCreateParams): Promise<{ url: string | null }> } };
  billingPortal: { sessions: { create(params: Stripe.BillingPortal.SessionCreateParams): Promise<{ url: string }> } };
  webhooks: { constructEvent(payload: string, header: string, secret: string): Stripe.Event };
};

const PAID_PLANS: PaidPlan[] = ["starter", "growth", "agency"];

export class StripeGateway implements BillingGateway {
  constructor(
    private readonly stripe: StripeClient,
    private readonly webhookSecret: string,
    private readonly prices: Record<PaidPlan, string>,
  ) {}

  async createCheckoutSession(input: {
    orgId: string;
    plan: PaidPlan;
    customerId: string | null;
    email: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<{ url: string }> {
    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: this.prices[input.plan], quantity: 1 }],
      client_reference_id: input.orgId,
      metadata: { org_id: input.orgId },
      subscription_data: { metadata: { org_id: input.orgId } },
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      ...(input.customerId ? { customer: input.customerId } : { customer_email: input.email }),
    });
    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return { url: session.url };
  }

  async createPortalSession(input: { customerId: string; returnUrl: string }): Promise<{ url: string }> {
    const session = await this.stripe.billingPortal.sessions.create({
      customer: input.customerId,
      return_url: input.returnUrl,
    });
    return { url: session.url };
  }

  parseWebhook(rawBody: string, signature: string | null): BillingEvent {
    if (!signature) throw new Error("Missing stripe-signature header");
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, this.webhookSecret);
    // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check -- we only handle a few of Stripe's many event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const customerId = idOf(session.customer);
        const subscriptionId = idOf(session.subscription);
        if (session.mode !== "subscription" || !customerId || !subscriptionId) return { type: "ignored" };
        return {
          type: "subscription_upserted",
          orgId: session.client_reference_id ?? session.metadata?.org_id ?? null,
          customerId,
          subscriptionId,
          plan: null,
          status: "active",
          currentPeriodEnd: null,
        };
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object;
        const item = sub.items.data.at(0);
        return {
          type: "subscription_upserted",
          orgId: sub.metadata.org_id ?? null,
          customerId: idOf(sub.customer) ?? "",
          subscriptionId: sub.id,
          plan: this.planForPrice(item?.price.id),
          status: sub.status,
          currentPeriodEnd: item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null,
        };
      }
      case "customer.subscription.deleted":
        return { type: "subscription_deleted", subscriptionId: event.data.object.id };
      default:
        return { type: "ignored" };
    }
  }

  private planForPrice(priceId: string | undefined): PaidPlan | null {
    if (!priceId) return null;
    return PAID_PLANS.find((p) => this.prices[p] === priceId) ?? null;
  }
}

function idOf(ref: string | { id: string } | null | undefined): string | null {
  if (!ref) return null;
  return typeof ref === "string" ? ref : ref.id;
}
