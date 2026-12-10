import type { Update } from "@/lib/db/types";
import type { Db } from "@/lib/supabase/types";
import type { BillingEvent, PaidPlan } from "./types";

export type SubscriptionRow = {
  org_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  plan: PaidPlan;
  status: string;
  current_period_end: string | null;
};

export type SubscriptionPatch = Partial<Pick<SubscriptionRow, "plan" | "status" | "current_period_end">>;

export type SubscriptionStore = {
  upsertByOrg(row: SubscriptionRow): Promise<void>;
  updateBySubscriptionId(subscriptionId: string, patch: SubscriptionPatch): Promise<void>;
  findOrgByCustomer(customerId: string): Promise<string | null>;
};

export async function applyBillingEvent(db: SubscriptionStore, event: BillingEvent): Promise<void> {
  switch (event.type) {
    case "ignored":
      return;
    case "subscription_deleted":
      await db.updateBySubscriptionId(event.subscriptionId, { status: "canceled" });
      return;
    case "subscription_upserted": {
      // Without a known plan (e.g. checkout.session.completed) we cannot create a row, so only
      // refresh the status of an existing one. The customer.subscription.* events carry the plan.
      if (!event.plan) {
        const patch: SubscriptionPatch = { status: event.status };
        if (event.currentPeriodEnd) patch.current_period_end = event.currentPeriodEnd;
        await db.updateBySubscriptionId(event.subscriptionId, patch);
        return;
      }
      const orgId = event.orgId ?? (await db.findOrgByCustomer(event.customerId));
      if (!orgId) throw new Error(`No org for Stripe customer ${event.customerId}`);
      await db.upsertByOrg({
        org_id: orgId,
        stripe_customer_id: event.customerId,
        stripe_subscription_id: event.subscriptionId,
        plan: event.plan,
        status: event.status,
        current_period_end: event.currentPeriodEnd,
      });
    }
  }
}

export function supabaseSubscriptionStore(db: Db): SubscriptionStore {
  return {
    async upsertByOrg(row) {
      const { error } = await db
        .from("subscriptions")
        .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: "org_id" });
      if (error) throw new Error(error.message);
    },
    async updateBySubscriptionId(subscriptionId, patch) {
      const update: Update<"subscriptions"> = { ...patch, updated_at: new Date().toISOString() };
      const { error } = await db.from("subscriptions").update(update).eq("stripe_subscription_id", subscriptionId);
      if (error) throw new Error(error.message);
    },
    async findOrgByCustomer(customerId) {
      const { data, error } = await db
        .from("subscriptions")
        .select("org_id")
        .eq("stripe_customer_id", customerId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data?.org_id ?? null;
    },
  };
}
