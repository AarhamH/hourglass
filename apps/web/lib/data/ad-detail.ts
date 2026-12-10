import {
  adRightsStatus,
  type AdRightsStatus,
  type AdStatus,
  type MatchMethod,
  type RightsStatus,
} from "@hourglass/core";
import { assetEndDates } from "@/lib/ads/linking";
import type { Row } from "@/lib/db/types";
import type { Session } from "@/lib/session";
import { unwrap, unwrapMaybe } from "./result";

export type AdLink = {
  assetId: string;
  assetName: string;
  creatorName: string | null;
  method: MatchMethod;
  confidence: number;
  termEnd: string | null;
  status: RightsStatus;
};

export type AdDetail = {
  ad: Pick<Row<"ads">, "id" | "ad_id" | "creative_id" | "partnership_handle" | "name" | "status">;
  rightsStatus: AdRightsStatus;
  links: AdLink[];
  assets: { id: string; name: string }[];
};

/** One ad with its links and the org's assets, or null when the ad is not in this org. */
export async function loadAdDetail({ supabase, orgId }: Session, id: string, today: string): Promise<AdDetail | null> {
  const label = "Failed to load ad";
  const ad = unwrapMaybe(
    await supabase
      .from("ads")
      .select("id, ad_id, creative_id, partnership_handle, name, status")
      .eq("org_id", orgId)
      .eq("id", id)
      .maybeSingle(),
    label,
  );
  if (!ad) return null;

  const [links, assets, terms, creators] = await Promise.all([
    supabase.from("ad_asset_links").select("asset_id, match_method, confidence").eq("org_id", orgId).eq("ad_id", id),
    supabase.from("assets").select("id, name, creator_id").eq("org_id", orgId).order("name"),
    supabase.from("rights_terms").select("asset_id, end_date").eq("org_id", orgId).not("confirmed_at", "is", null),
    supabase.from("creators").select("id, name").eq("org_id", orgId),
  ]);
  const assetRows = unwrap(assets, label);
  const termRows = unwrap(terms, label);
  const creatorNames = new Map(unwrap(creators, label).map((c) => [c.id, c.name]));
  const assetById = new Map(assetRows.map((a) => [a.id, a]));

  const adLinks: AdLink[] = unwrap(links, label).flatMap((l) => {
    const asset = assetById.get(l.asset_id);
    if (!asset) return [];
    const dates = assetEndDates(termRows, l.asset_id);
    const known = dates.filter((d): d is string => d !== null).sort();
    return [
      {
        assetId: asset.id,
        assetName: asset.name,
        creatorName: asset.creator_id ? (creatorNames.get(asset.creator_id) ?? null) : null,
        method: l.match_method as MatchMethod,
        confidence: l.confidence,
        termEnd: dates.includes(null) ? null : (known.at(-1) ?? null),
        // Not running, so a lapsed term shows as plain "expired" on the link row.
        status: adRightsStatus({ status: "archived", linkedEndDates: dates, today }) as RightsStatus,
      },
    ];
  });

  return {
    ad,
    rightsStatus: adRightsStatus({
      status: ad.status as AdStatus,
      linkedEndDates: adLinks.flatMap((l) => assetEndDates(termRows, l.assetId)),
      today,
    }),
    links: adLinks,
    assets: assetRows.map((a) => ({ id: a.id, name: a.name })),
  };
}
