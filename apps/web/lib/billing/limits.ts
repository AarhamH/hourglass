import { canAddAssets, PLANS, type PlanId } from "@hourglass/core";
import type { Session } from "@/lib/session";

export type LimitCheck = { ok: true } | { ok: false; message: string };

export function checkAssetLimit({
  plan,
  currentCount,
  adding,
}: {
  plan: PlanId;
  currentCount: number;
  adding: number;
}): LimitCheck {
  if (canAddAssets(plan, currentCount, adding)) return { ok: true };
  const { label, assetLimit } = PLANS[plan];
  return {
    ok: false,
    message: `Your ${label} plan tracks up to ${assetLimit} assets. Upgrade in Settings to add more.`,
  };
}

/** Number of assets the org already tracks. */
export async function countOrgAssets({ supabase, orgId }: Pick<Session, "supabase" | "orgId">): Promise<number> {
  const { count, error } = await supabase
    .from("assets")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId);
  if (error) throw new Error(`Failed to count assets: ${error.message}`);
  return count ?? 0;
}
