"use server";

import { revalidatePath } from "next/cache";
import { planAllows } from "@hourglass/core";
import { loadOrgPlan } from "@/lib/data/plan";
import { parseFees, type FeeActionState } from "@/lib/exposure/fees";
import { formText, type FormStateAction } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { getSession } from "@/lib/session";

function refresh() {
  revalidatePath(routes.exposure);
  revalidatePath(routes.dashboard);
}

/** The org-wide fee used for any term without its own. Open to every plan, since it drives the headline figure. */
export const saveDefaultFees: FormStateAction<FeeActionState> = async (_previous, formData) => {
  const parsed = parseFees(formText(formData, "baseFee"), formText(formData, "monthlyRate"));
  if (!parsed.ok) return parsed;
  const { supabase, orgId } = await getSession();
  const { error } = await supabase
    .from("orgs")
    .update({
      default_base_fee_cents: parsed.value.baseFeeCents,
      default_monthly_rate_percent: parsed.value.monthlyRatePercent,
    })
    .eq("id", orgId);
  if (error) return { ok: false, error: "Could not save the default fee." };
  refresh();
  return { ok: true };
};

/** The actual fee for one term, replacing the estimate. Part of the paid exposure breakdown. */
export const saveTermFees: FormStateAction<FeeActionState> = async (_previous, formData) => {
  const termId = formText(formData, "termId");
  if (!termId) return { ok: false, error: "Missing term." };
  const parsed = parseFees(formText(formData, "baseFee"), formText(formData, "monthlyRate"));
  if (!parsed.ok) return parsed;
  const session = await getSession();
  const { plan } = await loadOrgPlan(session);
  if (!planAllows(plan, "exposure")) return { ok: false, error: "Per-term fees are a paid feature." };
  const { error } = await session.supabase
    .from("rights_terms")
    .update({ base_fee_cents: parsed.value.baseFeeCents, monthly_rate_percent: parsed.value.monthlyRatePercent })
    .eq("org_id", session.orgId)
    .eq("id", termId);
  if (error) return { ok: false, error: "Could not save the fee." };
  refresh();
  return { ok: true };
};
