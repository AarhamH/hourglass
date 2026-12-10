import { planFromSubscription, type PlanId } from "@hourglass/core";
import type { Session } from "@/lib/session";
import { unwrapMaybe } from "./result";

export type OrgPlan = {
  plan: PlanId;
  customerId: string | null;
  status: string | null;
  currentPeriodEnd: string | null;
};

/** The org's effective plan from its subscription row; `free` when none or not active. */
export async function loadOrgPlan({ supabase, orgId }: Pick<Session, "supabase" | "orgId">): Promise<OrgPlan> {
  const sub = unwrapMaybe(
    await supabase
      .from("subscriptions")
      .select("plan, status, stripe_customer_id, current_period_end")
      .eq("org_id", orgId)
      .maybeSingle(),
    "Failed to load subscription",
  );
  return {
    plan: planFromSubscription(sub),
    customerId: sub?.stripe_customer_id ?? null,
    status: sub?.status ?? null,
    currentPeriodEnd: sub?.current_period_end ?? null,
  };
}
