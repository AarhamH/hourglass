import { adRightsStatus, type AdRightsStatus, type AdStatus } from "@hourglass/core";
import { assetEndDates } from "@/lib/ads/linking";
import { appUrl } from "@/lib/env/public";
import { routes } from "@/lib/routes";
import type { Session } from "@/lib/session";
import { unwrap } from "./result";

export type ExtensionAdStatus = { status: AdRightsStatus; endDate: string | null; adUrl: string };

/** Rights status for the tracked ads among `adIds` (platform ad IDs), keyed by platform ad ID. */
export async function loadExtensionStatuses(
  { supabase, orgId }: Session,
  adIds: string[],
  today: string,
): Promise<Record<string, ExtensionAdStatus>> {
  if (adIds.length === 0) return {};
  const label = "Failed to load ad statuses";
  const ads = unwrap(
    await supabase.from("ads").select("id, ad_id, status").eq("org_id", orgId).in("ad_id", adIds),
    label,
  );
  if (ads.length === 0) return {};
  const links = unwrap(
    await supabase
      .from("ad_asset_links")
      .select("ad_id, asset_id")
      .eq("org_id", orgId)
      .in(
        "ad_id",
        ads.map((a) => a.id),
      ),
    label,
  );
  const assetIds = [...new Set(links.map((l) => l.asset_id))];
  const terms =
    assetIds.length === 0
      ? []
      : unwrap(
          await supabase
            .from("rights_terms")
            .select("asset_id, end_date")
            .eq("org_id", orgId)
            .not("confirmed_at", "is", null)
            .in("asset_id", assetIds),
          label,
        );
  const base = appUrl();
  const out: Record<string, ExtensionAdStatus> = {};
  for (const ad of ads) {
    const linked = links.filter((l) => l.ad_id === ad.id).map((l) => l.asset_id);
    const linkedEndDates = linked.flatMap((id) => assetEndDates(terms, id));
    const dates = linkedEndDates.filter((d): d is string => d !== null).sort();
    out[ad.ad_id] = {
      status: adRightsStatus({ status: ad.status as AdStatus, linkedEndDates, today }),
      endDate: dates[0] ?? null,
      adUrl: base + routes.adDetail(ad.id),
    };
  }
  return out;
}
