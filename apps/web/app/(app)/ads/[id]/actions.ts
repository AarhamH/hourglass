"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isManualMethod, manualLinkRow } from "@/lib/ads/linking";
import type { Json } from "@/lib/db/database.types";
import { formText } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { getSession, type Session } from "@/lib/session";

const AD_STATUSES = ["active", "paused", "archived"] as const;

function uuid(form: FormData, name: string): string {
  const parsed = z.uuid().safeParse(formText(form, name));
  if (!parsed.success) throw new Error(`Invalid ${name}`);
  return parsed.data;
}

async function audit(
  { supabase, orgId, userId }: Session,
  action: string,
  adId: string,
  before: Json | null,
  after: Json | null,
): Promise<void> {
  const { error } = await supabase
    .from("audit_log")
    .insert({ org_id: orgId, actor_id: userId, action, entity_type: "ad", entity_id: adId, before, after });
  if (error) throw new Error(`Failed to write audit log: ${error.message}`);
}

function refresh(adId: string): void {
  revalidatePath(routes.ads);
  revalidatePath(routes.adDetail(adId));
}

export async function linkAsset(formData: FormData): Promise<void> {
  const session = await getSession();
  const adId = uuid(formData, "adId");
  const assetId = uuid(formData, "assetId");
  const method = formText(formData, "method");
  if (!isManualMethod(method)) throw new Error("Invalid method");

  const { supabase, orgId, userId } = session;
  const row = manualLinkRow({ orgId, adId, assetId, method, userId });
  const { error } = await supabase.from("ad_asset_links").upsert(row, { onConflict: "ad_id,asset_id" });
  if (error) throw new Error(`Failed to link asset: ${error.message}`);
  await audit(session, "ad.asset_linked", adId, null, {
    asset_id: assetId,
    match_method: method,
    confidence: row.confidence,
  });
  refresh(adId);
}

export async function unlinkAsset(formData: FormData): Promise<void> {
  const session = await getSession();
  const adId = uuid(formData, "adId");
  const assetId = uuid(formData, "assetId");

  const { supabase, orgId } = session;
  const { error } = await supabase
    .from("ad_asset_links")
    .delete()
    .eq("org_id", orgId)
    .eq("ad_id", adId)
    .eq("asset_id", assetId);
  if (error) throw new Error(`Failed to unlink asset: ${error.message}`);
  await audit(session, "ad.asset_unlinked", adId, { asset_id: assetId }, null);
  refresh(adId);
}

export async function setAdStatus(formData: FormData): Promise<void> {
  const session = await getSession();
  const adId = uuid(formData, "adId");
  const status = formText(formData, "status");
  if (!(AD_STATUSES as readonly string[]).includes(status)) throw new Error("Invalid status");

  const { supabase, orgId } = session;
  const { error } = await supabase.from("ads").update({ status }).eq("org_id", orgId).eq("id", adId);
  if (error) throw new Error(`Failed to update ad: ${error.message}`);
  await audit(session, "ad.status_changed", adId, null, { status });
  refresh(adId);
}
