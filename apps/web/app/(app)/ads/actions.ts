"use server";

import { revalidatePath } from "next/cache";
import { planHandleLinks, type AutoLinkState } from "@/lib/ads/linking";
import { parseAdPaste, type PasteAdsState } from "@/lib/ads/paste";
import { unwrap } from "@/lib/data/result";
import { formText, type FormStateAction } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { getSession } from "@/lib/session";

export const pasteAds: FormStateAction<PasteAdsState> = async (_previous, formData) => {
  const { supabase, orgId, userId } = await getSession();
  const text = formText(formData, "ads");
  if (text === "") return { ok: false, saved: 0, errors: [], message: "Paste at least one ad." };

  const { rows, errors } = parseAdPaste(text);
  if (rows.length === 0) return { ok: false, saved: 0, errors, message: "No valid ads found." };

  const { error } = await supabase.from("ads").upsert(
    rows.map((r) => ({
      org_id: orgId,
      ad_id: r.adId,
      creative_id: r.creativeId,
      partnership_handle: r.partnershipHandle,
      name: r.name,
      created_by: userId,
    })),
    { onConflict: "org_id,ad_id", ignoreDuplicates: false },
  );
  if (error) return { ok: false, saved: 0, errors, message: "Could not save ads." };

  revalidatePath(routes.ads);
  return { ok: true, saved: rows.length, errors };
};

export const autoLinkByHandle: FormStateAction<AutoLinkState> = async () => {
  const { supabase, orgId, userId } = await getSession();
  const [ads, assets, creators, links] = await Promise.all([
    supabase.from("ads").select("id, partnership_handle").eq("org_id", orgId),
    supabase.from("assets").select("id, creator_id").eq("org_id", orgId),
    supabase.from("creators").select("id, handle").eq("org_id", orgId),
    supabase.from("ad_asset_links").select("ad_id, asset_id").eq("org_id", orgId),
  ]);
  try {
    const rows = planHandleLinks({
      orgId,
      ads: unwrap(ads, "ads"),
      assets: unwrap(assets, "assets"),
      creators: unwrap(creators, "creators"),
      existing: unwrap(links, "links"),
    });
    if (rows.length === 0) return { ok: true, message: "Linked 0 ads" };

    const { error } = await supabase.from("ad_asset_links").upsert(
      rows.map((r) => ({ ...r, linked_by: userId })),
      { onConflict: "ad_id,asset_id", ignoreDuplicates: true },
    );
    if (error) return { ok: false, message: "Could not link ads." };

    const adCount = new Set(rows.map((r) => r.ad_id)).size;
    await supabase.from("audit_log").insert({
      org_id: orgId,
      actor_id: userId,
      action: "ad.auto_linked",
      entity_type: "ad",
      entity_id: null,
      after: { links: rows.length, ads: adCount },
    });
    revalidatePath(routes.ads);
    return { ok: true, message: `Linked ${adCount} ${adCount === 1 ? "ad" : "ads"}` };
  } catch {
    return { ok: false, message: "Could not link ads." };
  }
};
