// Deno entry point. Kept thin; all logic lives in handler.ts.
import { createClient } from "@supabase/supabase-js";
import type { AlertKind } from "@hourglass/core";
import { runAlertSweep, type AlertStore, type ConfirmedTerm } from "./handler.ts";
import { ResendMailer } from "./resend.ts";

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
function buildStore(db: any): AlertStore {
  return {
    async listConfirmedTerms() {
      const { data, error } = await db
        .from("rights_terms")
        .select("id, org_id, end_date, assets(name, creators(name))")
        .not("confirmed_at", "is", null);
      if (error) throw error;
      return (data ?? []).map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (r: any): ConfirmedTerm => ({
          termId: r.id,
          orgId: r.org_id,
          endDate: r.end_date,
          assetName: r.assets?.name ?? "Untitled asset",
          creatorName: r.assets?.creators?.name ?? "Unknown creator",
        }),
      );
    },
    async listSentAlerts() {
      const { data, error } = await db.from("alerts").select("rights_term_id, kind");
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (data ?? []).map((a: any) => ({ termId: a.rights_term_id, kind: a.kind as AlertKind }));
    },
    async listOrgRecipients(orgId: string) {
      const { data, error } = await db.from("members").select("email").eq("org_id", orgId);
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (data ?? []).map((m: any) => m.email as string);
    },
    async claimAlert(termId: string, orgId: string, kind: AlertKind) {
      const { data, error } = await db
        .from("alerts")
        .insert({ rights_term_id: termId, org_id: orgId, kind })
        .select("id")
        .single();
      if (error) {
        if (error.code === "23505") return false;
        throw error;
      }
      return data.id as string;
    },
    async markSent(alertId: string) {
      const { error } = await db.from("alerts").update({ sent_at: new Date().toISOString() }).eq("id", alertId);
      if (error) throw error;
    },
    async releaseClaim(alertId: string) {
      const { error } = await db.from("alerts").delete().eq("id", alertId);
      if (error) throw error;
    },
  };
}

Deno.serve(async (req) => {
  const serviceKey = must("SUPABASE_SERVICE_ROLE_KEY");
  if (req.headers.get("Authorization") !== `Bearer ${serviceKey}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = createClient(must("SUPABASE_URL"), serviceKey);
  const result = await runAlertSweep({
    store: buildStore(db),
    mailer: new ResendMailer(must("RESEND_API_KEY")),
    today: new Date().toISOString().slice(0, 10),
    appUrl: must("NEXT_PUBLIC_APP_URL"),
    from: must("ALERTS_FROM_EMAIL"),
  });
  return Response.json(result);
});
