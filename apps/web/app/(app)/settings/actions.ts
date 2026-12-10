"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getBillingGateway, type PaidPlan } from "@/lib/billing";
import { loadOrgPlan } from "@/lib/data/plan";
import { appUrl } from "@/lib/env/public";
import { formText, type FormAction, type FormStateAction } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { getSession } from "@/lib/session";
import { parseSlackWebhookUrl } from "@/lib/settings/slack-url";
import type { SettingsActionState } from "@/lib/settings/state";

const PAID_PLANS: readonly string[] = ["starter", "growth", "agency"];
const isPaidPlan = (value: string): value is PaidPlan => PAID_PLANS.includes(value);

export const startCheckout: FormAction = async (formData) => {
  const plan = formText(formData, "plan");
  if (!isPaidPlan(plan)) redirect(`${routes.settings}?checkout=invalid`);
  const session = await getSession();
  const { customerId } = await loadOrgPlan(session);
  const base = appUrl() + routes.settings;
  const { url } = await getBillingGateway().createCheckoutSession({
    orgId: session.orgId,
    plan,
    customerId,
    email: session.email,
    successUrl: `${base}?checkout=success`,
    cancelUrl: `${base}?checkout=cancel`,
  });
  redirect(url);
};

export const openPortal: FormStateAction<SettingsActionState> = async () => {
  const { customerId } = await loadOrgPlan(await getSession());
  if (!customerId) return { ok: false, error: "No billing account yet. Choose a plan first." };
  const { url } = await getBillingGateway().createPortalSession({
    customerId,
    returnUrl: appUrl() + routes.settings,
  });
  redirect(url);
};

export const saveSlackWebhook: FormStateAction<SettingsActionState> = async (_previous, formData) => {
  const parsed = parseSlackWebhookUrl(formText(formData, "slackWebhookUrl"));
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const { supabase, orgId } = await getSession();
  const { error } = await supabase.from("orgs").update({ slack_webhook_url: parsed.value }).eq("id", orgId);
  if (error) return { ok: false, error: "Could not save the Slack webhook." };
  revalidatePath(routes.settings);
  return { ok: true };
};
