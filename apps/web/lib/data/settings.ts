import type { Session } from "@/lib/session";
import { loadOrgPlan, type OrgPlan } from "./plan";
import { unwrapMaybe } from "./result";

export type Settings = { plan: OrgPlan; assetCount: number; slackWebhookUrl: string | null };

export async function loadSettings(session: Session): Promise<Settings> {
  const { supabase, orgId } = session;
  const [plan, assets, org] = await Promise.all([
    loadOrgPlan(session),
    supabase.from("assets").select("id", { count: "exact", head: true }).eq("org_id", orgId),
    supabase.from("orgs").select("slack_webhook_url").eq("id", orgId).maybeSingle(),
  ]);
  if (assets.error) throw new Error(`Failed to count assets: ${assets.error.message}`);
  const row = unwrapMaybe(org, "Failed to load org");
  return { plan, assetCount: assets.count ?? 0, slackWebhookUrl: row?.slack_webhook_url ?? null };
}
