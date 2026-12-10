import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeSupabase } from "@/test/fake-supabase";

let db: FakeSupabase;
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const createCheckoutSession = vi.fn();
const createPortalSession = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => redirect(u) }));
vi.mock("@/lib/env/public", () => ({ appUrl: () => "http://app.test" }));
vi.mock("@/lib/billing", () => ({
  getBillingGateway: () => ({ createCheckoutSession, createPortalSession }),
}));
vi.mock("@/lib/session", () => ({
  getSession: async () => ({ supabase: db, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" }),
}));

import { openPortal, saveSlackWebhook, startCheckout } from "./actions";

const form = (name: string, value: string) => {
  const f = new FormData();
  f.set(name, value);
  return f;
};
const SUB = { plan: "growth", status: "active", stripe_customer_id: "cus_1", current_period_end: null };

describe("settings actions", () => {
  beforeEach(() => {
    redirect.mockClear();
    createCheckoutSession.mockReset().mockResolvedValue({ url: "http://app.test/fixture/checkout" });
    createPortalSession.mockReset().mockResolvedValue({ url: "http://app.test/fixture/portal" });
    db = fakeSupabase({ subscriptions: [{ data: null, error: null }], orgs: [{ data: null, error: null }] });
  });

  it("startCheckout calls the gateway with org and plan, then redirects", async () => {
    await expect(startCheckout(form("plan", "growth"))).rejects.toThrow("REDIRECT:http://app.test/fixture/checkout");
    expect(createCheckoutSession).toHaveBeenCalledWith({
      orgId: "o1",
      plan: "growth",
      customerId: null,
      email: "a@b.c",
      successUrl: "http://app.test/settings?checkout=success",
      cancelUrl: "http://app.test/settings?checkout=cancel",
    });
  });

  it("startCheckout rejects unknown plans without calling the gateway", async () => {
    await expect(startCheckout(form("plan", "free"))).rejects.toThrow("REDIRECT:/settings");
    expect(createCheckoutSession).not.toHaveBeenCalled();
  });

  it("openPortal without a subscription returns an error and does not redirect", async () => {
    const state = await openPortal({ ok: false }, new FormData());
    expect(state.ok).toBe(false);
    expect(state.error).toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
    expect(createPortalSession).not.toHaveBeenCalled();
  });

  it("openPortal redirects to the portal when subscribed", async () => {
    db = fakeSupabase({ subscriptions: [{ data: SUB, error: null }] });
    await expect(openPortal({ ok: false }, new FormData())).rejects.toThrow("REDIRECT:http://app.test/fixture/portal");
    expect(createPortalSession).toHaveBeenCalledWith({ customerId: "cus_1", returnUrl: "http://app.test/settings" });
  });

  it("saveSlackWebhook rejects an invalid URL without writing", async () => {
    const state = await saveSlackWebhook({ ok: false }, form("slackWebhookUrl", "https://evil.example/x"));
    expect(state.ok).toBe(false);
    expect(db.calls).toHaveLength(0);
  });

  it("saveSlackWebhook saves a valid URL scoped to the org", async () => {
    const url = "https://hooks.slack.com/services/T/B/x";
    expect(await saveSlackWebhook({ ok: false }, form("slackWebhookUrl", url))).toEqual({ ok: true });
    expect(db.calls[0]?.ops).toEqual([
      ["update", [{ slack_webhook_url: url }]],
      ["eq", ["id", "o1"]],
    ]);
  });

  it("saveSlackWebhook clears on empty", async () => {
    await saveSlackWebhook({ ok: false }, form("slackWebhookUrl", ""));
    expect(db.calls[0]?.ops[0]).toEqual(["update", [{ slack_webhook_url: null }]]);
  });
});
