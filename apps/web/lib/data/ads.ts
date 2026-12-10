import type { Row } from "@/lib/db/types";
import type { Session } from "@/lib/session";
import { unwrap } from "./result";

export type AdListItem = Pick<Row<"ads">, "id" | "ad_id" | "creative_id" | "partnership_handle" | "name" | "status"> & {
  linkCount: number;
};

/** The org's ads, newest first, each with how many assets it is linked to. */
export async function loadAds({ supabase, orgId }: Session): Promise<AdListItem[]> {
  const [ads, links] = await Promise.all([
    supabase
      .from("ads")
      .select("id, ad_id, creative_id, partnership_handle, name, status")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
    supabase.from("ad_asset_links").select("id, ad_id").eq("org_id", orgId),
  ]);
  const label = "Failed to load ads";
  const counts = new Map<string, number>();
  for (const link of unwrap(links, label)) counts.set(link.ad_id, (counts.get(link.ad_id) ?? 0) + 1);
  return unwrap(ads, label).map((ad) => ({ ...ad, linkCount: counts.get(ad.id) ?? 0 }));
}
