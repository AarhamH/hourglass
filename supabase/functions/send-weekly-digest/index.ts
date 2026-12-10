// Deno entry point. Kept thin; all logic lives in handler.ts.
import { createClient } from "@supabase/supabase-js";
import { planFromSubscription } from "@hourglass/core";
import { runDigest, type DigestStore } from "./handler.ts";
import { ResendMailer } from "../send-expiry-alerts/resend.ts";
import { WebhookSlackNotifier } from "../_shared/slack.ts";

declare const Deno: {
  env: { get(k: string): string | undefined };
  serve(h: (req: Request) => Promise<Response> | Response): void;
};

function must(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildStore(db: any): DigestStore {
  return {
    async listOrgs() {
      const { data, error } = await db.from("orgs").select("id, name, slack_webhook_url");
      if (error) throw error;
      const { data: subs, error: sErr } = await db.from("subscriptions").select("org_id, plan, status");
      if (sErr) throw sErr;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const subByOrg = new Map<string, any>((subs ?? []).map((s: any) => [s.org_id, s]));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (data ?? []).map((o: any) => ({
        orgId: o.id as string,
        orgName: (o.name as string | null) ?? "Your organization",
        slackWebhookUrl: (o.slack_webhook_url as string | null) ?? null,
        plan: planFromSubscription(subByOrg.get(o.id) ?? null),
      }));
    },
    async listOrgTerms(orgId: string) {
      const { data, error } = await db
        .from("rights_terms")
        .select("id, asset_id, end_date, assets(name, creators(name))")
        .eq("org_id", orgId)
        .not("confirmed_at", "is", null);
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (data ?? []).map((r: any) => ({
        termId: r.id as string,
        assetId: r.asset_id as string,
        endDate: (r.end_date as string | null) ?? null,
        assetName: r.assets?.name ?? "Untitled asset",
        creatorName: r.assets?.creators?.name ?? "Unknown creator",
      }));
    },
    async listOrgRunning(orgId: string) {
      const { data, error } = await db
        .from("ad_asset_links")
        .select("asset_id, ad_id, ads!inner(status)")
        .eq("org_id", orgId)
        .eq("ads.status", "active");
      if (error) throw error;
      const adsByAsset = new Map<string, Set<string>>();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const l of (data ?? []) as any[]) {
        const set = adsByAsset.get(l.asset_id) ?? new Set<string>();
        set.add(l.ad_id);
        adsByAsset.set(l.asset_id, set);
      }
      return [...adsByAsset].map(([assetId, ads]) => ({ assetId, activeAdCount: ads.size }));
    },
    async listOrgRecipients(orgId: string) {
      const { data, error } = await db.from("members").select("email").eq("org_id", orgId);
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (data ?? []).map((m: any) => m.email as string);
    },
  };
}

Deno.serve(async (req) => {
  const serviceKey = must("SUPABASE_SERVICE_ROLE_KEY");
  if (req.headers.get("Authorization") !== `Bearer ${serviceKey}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = createClient(must("SUPABASE_URL"), serviceKey);
  const result = await runDigest({
    store: buildStore(db),
    mailer: new ResendMailer(must("RESEND_API_KEY")),
    slack: new WebhookSlackNotifier(fetch),
    today: new Date().toISOString().slice(0, 10),
    appUrl: must("NEXT_PUBLIC_APP_URL"),
    from: must("ALERTS_FROM_EMAIL"),
  });
  return Response.json(result);
});
