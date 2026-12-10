import type Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
import { FixtureGateway } from "./fixture";
import { StripeGateway, type StripeClient } from "./stripe";

const prices = { starter: "price_s", growth: "price_g", agency: "price_a" };

function makeGateway(event?: unknown) {
  const checkoutCreate = vi.fn().mockResolvedValue({ url: "https://stripe.test/checkout" });
  const portalCreate = vi.fn().mockResolvedValue({ url: "https://stripe.test/portal" });
  const client: StripeClient = {
    checkout: { sessions: { create: checkoutCreate } },
    billingPortal: { sessions: { create: portalCreate } },
    webhooks: {
      constructEvent(_payload, header, secret) {
        if (header !== "good" || secret !== "whsec") throw new Error("bad signature");
        return JSON.parse(JSON.stringify(event)) as Stripe.Event;
      },
    },
  };
  return { gateway: new StripeGateway(client, "whsec", prices), checkoutCreate, portalCreate };
}

function subEvent(type: string, priceId: string) {
  return {
    type,
    data: {
      object: {
        id: "sub_1",
        customer: "cus_1",
        status: "active",
        metadata: { org_id: "org_1" },
        items: { data: [{ price: { id: priceId }, current_period_end: 1_800_000_000 }] },
      },
    },
  };
}

describe("StripeGateway", () => {
  it("creates a checkout session with org metadata and the plan price", async () => {
    const { gateway, checkoutCreate } = makeGateway();
    const out = await gateway.createCheckoutSession({
      orgId: "org_1",
      plan: "growth",
      customerId: null,
      email: "a@b.co",
      successUrl: "https://app/ok",
      cancelUrl: "https://app/no",
    });
    expect(out.url).toBe("https://stripe.test/checkout");
    expect(checkoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "subscription",
        line_items: [{ price: "price_g", quantity: 1 }],
        client_reference_id: "org_1",
        metadata: { org_id: "org_1" },
        subscription_data: { metadata: { org_id: "org_1" } },
        customer_email: "a@b.co",
      }),
    );
  });

  it("reuses an existing customer", async () => {
    const { gateway, checkoutCreate } = makeGateway();
    await gateway.createCheckoutSession({
      orgId: "o",
      plan: "starter",
      customerId: "cus_9",
      email: "a@b.co",
      successUrl: "s",
      cancelUrl: "c",
    });
    const params = checkoutCreate.mock.calls[0]?.[0];
    expect(params.customer).toBe("cus_9");
    expect(params.customer_email).toBeUndefined();
  });

  it("creates a portal session", async () => {
    const { gateway, portalCreate } = makeGateway();
    expect(await gateway.createPortalSession({ customerId: "cus_1", returnUrl: "r" })).toEqual({
      url: "https://stripe.test/portal",
    });
    expect(portalCreate).toHaveBeenCalledWith({ customer: "cus_1", return_url: "r" });
  });

  it("maps subscription created and updated events", () => {
    for (const type of ["customer.subscription.created", "customer.subscription.updated"]) {
      const { gateway } = makeGateway(subEvent(type, "price_a"));
      expect(gateway.parseWebhook("{}", "good")).toEqual({
        type: "subscription_upserted",
        orgId: "org_1",
        customerId: "cus_1",
        subscriptionId: "sub_1",
        plan: "agency",
        status: "active",
        currentPeriodEnd: new Date(1_800_000_000 * 1000).toISOString(),
      });
    }
  });

  it("gives plan null for an unknown price", () => {
    const { gateway } = makeGateway(subEvent("customer.subscription.updated", "price_zzz"));
    const event = gateway.parseWebhook("{}", "good");
    expect(event).toMatchObject({ type: "subscription_upserted", plan: null });
  });

  it("maps subscription deleted", () => {
    const { gateway } = makeGateway(subEvent("customer.subscription.deleted", "price_s"));
    expect(gateway.parseWebhook("{}", "good")).toEqual({ type: "subscription_deleted", subscriptionId: "sub_1" });
  });

  it("maps checkout.session.completed", () => {
    const { gateway } = makeGateway({
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "subscription",
          customer: "cus_1",
          subscription: "sub_1",
          client_reference_id: "org_1",
          metadata: { org_id: "org_1" },
        },
      },
    });
    expect(gateway.parseWebhook("{}", "good")).toMatchObject({
      type: "subscription_upserted",
      orgId: "org_1",
      customerId: "cus_1",
      subscriptionId: "sub_1",
      plan: null,
    });
  });

  it("ignores other event types", () => {
    const { gateway } = makeGateway({ type: "invoice.paid", data: { object: {} } });
    expect(gateway.parseWebhook("{}", "good")).toEqual({ type: "ignored" });
  });

  it("throws on an invalid or missing signature", () => {
    const { gateway } = makeGateway(subEvent("customer.subscription.created", "price_s"));
    expect(() => gateway.parseWebhook("{}", "bad")).toThrow();
    expect(() => gateway.parseWebhook("{}", null)).toThrow();
  });
});

describe("FixtureGateway", () => {
  const gateway = new FixtureGateway("http://localhost:3000");

  it("returns local urls", async () => {
    const out = await gateway.createCheckoutSession({ plan: "growth" });
    expect(out.url).toBe("http://localhost:3000/settings?checkout=fixture&plan=growth");
  });

  it("parses a JSON body as an event", () => {
    expect(gateway.parseWebhook(JSON.stringify({ type: "ignored" }), null)).toEqual({ type: "ignored" });
  });
});
