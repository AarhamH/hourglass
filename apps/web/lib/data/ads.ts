import { adRightsStatus, type AdRightsStatus, type AdStatus } from "@hourglass/core";
import { assetEndDates } from "@/lib/ads/linking";
import type { Row } from "@/lib/db/types";
import type { Session } from "@/lib/session";
import { unwrap } from "./result";

export type AdListItem = Pick<Row<"ads">, "id" | "ad_id" | "creative_id" | "partnership_handle" | "name" | "status"> & {
  linkCount: number;
  rightsStatus: AdRightsStatus;
};

/** The org's ads, newest first, each with its link count and rights status as of `today`. */
export async function loadAds({ supabase, orgId }: Session, today: string): Promise<AdListItem[]> {
  const [ads, links, terms] = await Promise.all([
    supabase
      .from("ads")
      .select("id, ad_id, creative_id, partnership_handle, name, status")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
    supabase.from("ad_asset_links").select("id, ad_id, asset_id").eq("org_id", orgId),
    supabase.from("rights_terms").select("asset_id, end_date").eq("org_id", orgId).not("confirmed_at", "is", null),
  ]);
  const label = "Failed to load ads";
  const termRows = unwrap(terms, label);
  const assetsByAd = new Map<string, string[]>();
  for (const link of unwrap(links, label)) {
    assetsByAd.set(link.ad_id, [...(assetsByAd.get(link.ad_id) ?? []), link.asset_id]);
  }
  return unwrap(ads, label).map((ad) => {
    const assetIds = assetsByAd.get(ad.id) ?? [];
    return {
      ...ad,
      linkCount: assetIds.length,
      rightsStatus: adRightsStatus({
        status: ad.status as AdStatus,
        linkedEndDates: assetIds.flatMap((id) => assetEndDates(termRows, id)),
        today,
      }),
    };
  });
}
