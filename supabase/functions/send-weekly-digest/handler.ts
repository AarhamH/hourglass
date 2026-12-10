import { getRightsStatus, planAllows, type PlanId } from "@hourglass/core";
import type { SlackNotifier } from "../_shared/slack.ts";
import type { Mailer } from "../send-expiry-alerts/resend.ts";
import { renderDigestEmail, type DigestItem } from "./digest-email.tsx";

export type DigestTerm = {
  termId: string;
  assetId: string;
  assetName: string;
  creatorName: string;
  endDate: string | null;
};

export type DigestStore = {
  listOrgs(): Promise<{ orgId: string; orgName: string; slackWebhookUrl: string | null; plan: PlanId }[]>;
  /** Confirmed terms only. */
  listOrgTerms(orgId: string): Promise<DigestTerm[]>;
  listOrgRunning(orgId: string): Promise<{ assetId: string; activeAdCount: number }[]>;
  listOrgRecipients(orgId: string): Promise<string[]>;
};

export type Digest = {
  expiredRunning: DigestItem[];
  expiringSoon: DigestItem[];
  expired: DigestItem[];
  okCount: number;
};

function byEndDate(a: DigestItem, b: DigestItem): number {
  return (a.endDate ?? "").localeCompare(b.endDate ?? "");
}

export function buildDigest(p: {
  terms: DigestTerm[];
  running: { assetId: string; activeAdCount: number }[];
  today: string;
}): Digest {
  const adsByAsset = new Map<string, number>();
  for (const r of p.running) adsByAsset.set(r.assetId, (adsByAsset.get(r.assetId) ?? 0) + r.activeAdCount);
  const out: Digest = { expiredRunning: [], expiringSoon: [], expired: [], okCount: 0 };
  for (const t of p.terms) {
    const status = getRightsStatus({ endDate: t.endDate, today: p.today });
    const item: DigestItem = { ...t, activeAdCount: adsByAsset.get(t.assetId) ?? 0 };
    if (status === "expired") (item.activeAdCount > 0 ? out.expiredRunning : out.expired).push(item);
    else if (status === "expiring") out.expiringSoon.push(item);
    else out.okCount++;
  }
  out.expiredRunning.sort(byEndDate);
  out.expiringSoon.sort(byEndDate);
  out.expired.sort(byEndDate);
  return out;
}

export type DigestDeps = {
  store: DigestStore;
  mailer: Mailer;
  slack: SlackNotifier;
  today: string;
  appUrl: string;
  from: string;
};

export async function runDigest(d: DigestDeps): Promise<{ sent: number; skipped: number; failed: number }> {
  const out = { sent: 0, skipped: 0, failed: 0 };
  const dashboardUrl = `${d.appUrl.replace(/\/$/, "")}/dashboard`;
  const orgs = await d.store.listOrgs();
  for (const org of orgs) {
    try {
      const [terms, running] = await Promise.all([d.store.listOrgTerms(org.orgId), d.store.listOrgRunning(org.orgId)]);
      const digest = buildDigest({ terms, running, today: d.today });
      const total = digest.expiredRunning.length + digest.expiringSoon.length + digest.expired.length;
      if (total === 0) {
        out.skipped++;
        continue;
      }
      const to = await d.store.listOrgRecipients(org.orgId);
      if (to.length === 0) throw new Error("no recipients");
      const mail = await renderDigestEmail({ orgName: org.orgName, ...digest, dashboardUrl });
      await d.mailer.send({ from: d.from, to, ...mail });
      out.sent++;
      if (org.slackWebhookUrl && planAllows(org.plan, "slack")) {
        try {
          await d.slack.post(org.slackWebhookUrl, {
            text: `Hourglass weekly: ${digest.expiredRunning.length} expired and running, ${digest.expiringSoon.length} expiring in 14 days, ${digest.expired.length} expired. <${dashboardUrl}|Open Hourglass>`,
          });
        } catch {
          // Slack is best effort; the email already went out.
        }
      }
    } catch {
      out.failed++;
    }
  }
  return out;
}
