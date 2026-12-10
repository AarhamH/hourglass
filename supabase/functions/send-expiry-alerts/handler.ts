import { daysUntil, planAlerts, type AlertKind } from "@hourglass/core";
import { renderExpiryEmail } from "./email.tsx";
import type { Mailer } from "./resend.ts";

export type ConfirmedTerm = {
  termId: string;
  orgId: string;
  endDate: string | null;
  assetName: string;
  creatorName: string;
}

export type AlertStore = {
  listConfirmedTerms(): Promise<ConfirmedTerm[]>;
  listSentAlerts(): Promise<{ termId: string; kind: AlertKind }[]>;
  listOrgRecipients(orgId: string): Promise<string[]>;
  /** Returns the new alert id, or false when the (term, kind) row already exists. */
  claimAlert(termId: string, orgId: string, kind: AlertKind): Promise<string | false>;
  markSent(alertId: string): Promise<void>;
  releaseClaim(alertId: string): Promise<void>;
}

export type SweepDeps = {
  store: AlertStore;
  mailer: Mailer;
  today: string;
  appUrl: string;
  from: string;
}

export async function runAlertSweep(
  d: SweepDeps,
): Promise<{ sent: number; skipped: number; failed: number }> {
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
  const out = { sent: 0, skipped: 0, failed: 0 };

  for (const { termId, kind } of plan) {
    const term = byId.get(termId);
    if (!term) continue;
    if (term.endDate === null) continue;
    const claimId = await d.store.claimAlert(termId, term.orgId, kind);
    if (claimId === false) {
      out.skipped++;
      continue;
    }
    try {
      const to = await d.store.listOrgRecipients(term.orgId);
      if (to.length === 0) throw new Error("no recipients");
      const mail = await renderExpiryEmail({
        kind,
        assetName: term.assetName,
        creatorName: term.creatorName,
        endDate: term.endDate,
        daysLeft: Math.max(0, daysUntil(term.endDate, d.today)),
        dashboardUrl: `${d.appUrl.replace(/\/$/, "")}/dashboard`,
      });
      await d.mailer.send({ from: d.from, to, ...mail });
      await d.store.markSent(claimId);
      out.sent++;
    } catch {
      await d.store.releaseClaim(claimId);
      out.failed++;
    }
  }
  return out;
}
