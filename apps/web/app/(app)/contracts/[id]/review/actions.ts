"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { confirmTerm, supabaseConfirmDb } from "@/lib/contracts/confirm-terms";

function str(v: FormDataEntryValue | null): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}

export async function confirmTermAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { orgId, userId } = await getCurrentOrg(supabase);
  const termId = String(formData.get("term_id") ?? "");
  const contractId = String(formData.get("contract_id") ?? "");
  const edits = {
    usage_type: String(formData.get("usage_type") ?? ""),
    channels: String(formData.get("channels") ?? "")
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean),
    start_date: str(formData.get("start_date")),
    end_date: str(formData.get("end_date")),
    exclusivity: formData.get("exclusivity") === "on",
    exclusivity_scope: str(formData.get("exclusivity_scope")),
    fee_basis: str(formData.get("fee_basis")),
    asset_id: str(formData.get("asset_id")),
  };
  await confirmTerm(supabaseConfirmDb(supabase), { orgId, userId, termId, edits, now: new Date() });
  revalidatePath(`/contracts/${contractId}/review`);
}

export async function confirmAllUnchangedAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { orgId, userId } = await getCurrentOrg(supabase);
  const contractId = String(formData.get("contract_id") ?? "");
  const { data, error } = await supabase
    .from("rights_terms")
    .select("id, asset_id, usage_type, channels, start_date, end_date, exclusivity, exclusivity_scope, fee_basis")
    .eq("org_id", orgId)
    .eq("contract_id", contractId)
    .is("confirmed_by", null);
  if (error) throw new Error(`terms load failed: ${error.message}`);
  const db = supabaseConfirmDb(supabase);
  for (const { id, ...edits } of data ?? []) {
    await confirmTerm(db, { orgId, userId, termId: id, edits, now: new Date() });
  }
  revalidatePath(`/contracts/${contractId}/review`);
}
