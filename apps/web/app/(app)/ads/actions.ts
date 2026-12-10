"use server";

import { revalidatePath } from "next/cache";
import { parseAdPaste, type PasteAdsState } from "@/lib/ads/paste";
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
