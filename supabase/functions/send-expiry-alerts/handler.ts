import { daysUntil, planAlerts, planAllows, type AlertKind, type PlanId } from "@hourglass/core";
import { formatSlackAlert, type SlackNotifier } from "../_shared/slack.ts";
import { renderExpiryEmail } from "./email.tsx";
import type { Mailer } from "./resend.ts";

export type ConfirmedTerm = {
  termId: string;
  assetId: string;
  orgId: string;
  endDate: string | null;
  assetName: string;
  creatorName: string;
};

export type AlertStore = {
  listConfirmedTerms(): Promise<ConfirmedTerm[]>;
  listSentAlerts(): Promise<{ termId: string; kind: AlertKind }[]>;
  listOrgRecipients(orgId: string): Promise<string[]>;
  /** Confirmed terms whose asset is linked to at least one active ad. */
  listRunningLinks(): Promise<{ termId: string; adCount: number }[]>;
  getOrgChannels(orgId: string): Promise<{ slackWebhookUrl: string | null; plan: PlanId }>;
  /** Returns the new alert id, or false when the (term, kind) row already exists. */
  claimAlert(termId: string, orgId: string, kind: AlertKind | "expired_running"): Promise<string | false>;
  markSent(alertId: string): Promise<void>;
  releaseClaim(alertId: string): Promise<void>;
};

export type SweepDeps = {
  store: AlertStore;
  mailer: Mailer;
  slack: SlackNotifier;
  today: string;
  appUrl: string;
  from: string;
};

type SweepResult = { sent: number; skipped: number; failed: number; slackFailed: number };

export async function runAlertSweep(d: SweepDeps): Promise<SweepResult> {
  const terms = await d.store.listConfirmedTerms();
  const sentRows = await d.store.listSentAlerts();
  const sent: Record<string, AlertKind[]> = {};
  for (const r of sentRows) (sent[r.termId] ??= []).push(r.kind);

  const plan = planAlerts(
    terms.map((t) => ({ id: t.termId, endDate: t.endDate, confirmed: true })),
    sent,
    d.today,
  );
  const byId = new Map(terms.map((t) => [t.termId, t]));
  const out: SweepResult = { sent: 0, skipped: 0, failed: 0, slackFailed: 0 };
  const dashboardUrl = `${d.appUrl.replace(/\/$/, "")}/dashboard`;

  const items: { term: ConfirmedTerm; kind: AlertKind | "expired_running"; adCount: number }[] = [];
  for (const { termId, kind } of plan) {
    const term = byId.get(termId);
    if (term) items.push({ term, kind, adCount: 0 });
  }
  const running = await d.store.listRunningLinks();
  const runningById = new Map(running.map((r) => [r.termId, r.adCount]));
  for (const term of terms) {
    if (term.endDate === null || term.endDate >= d.today) continue;
    const adCount = runningById.get(term.termId);
    if (!adCount) continue;
    items.push({ term, kind: "expired_running", adCount });
  }

  for (const { term, kind, adCount } of items) {
    if (term.endDate === null) continue;
    const claimId = await d.store.claimAlert(term.termId, term.orgId, kind);
    if (claimId === false) {
      out.skipped++;
      continue;
    }
    try {
      const to = await d.store.listOrgRecipients(term.orgId);
      if (to.length === 0) throw new Error("no recipients");
      const props = {
        kind,
        assetName: term.assetName,
        creatorName: term.creatorName,
        endDate: term.endDate,
        daysLeft: Math.max(0, daysUntil(term.endDate, d.today)),
        adCount,
        dashboardUrl,
      };
      const mail = await renderExpiryEmail(props);
      await d.mailer.send({ from: d.from, to, ...mail });
      await d.store.markSent(claimId);
      out.sent++;
      try {
        const ch = await d.store.getOrgChannels(term.orgId);
        if (ch.slackWebhookUrl && planAllows(ch.plan, "slack")) {
          await d.slack.post(ch.slackWebhookUrl, formatSlackAlert(props));
        }
      } catch {
        out.slackFailed++;
      }
    } catch {
      await d.store.releaseClaim(claimId);
      out.failed++;
    }
  }
  return out;
}
