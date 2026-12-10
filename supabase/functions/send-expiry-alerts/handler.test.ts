import { describe, expect, it } from "vitest";
import type { AlertKind, PlanId } from "@hourglass/core";
import { runAlertSweep, type AlertStore, type ConfirmedTerm } from "./handler.ts";
import type { Mailer, MailMessage } from "./resend.ts";
import type { SlackNotifier } from "../_shared/slack.ts";

function makeStore(
  terms: (ConfirmedTerm & { confirmed?: boolean })[],
  opts: { running?: { termId: string; adCount: number }[]; slackWebhookUrl?: string | null; plan?: PlanId } = {},
) {
  const rows = new Map<string, { id: string; termId: string; kind: AlertKind | "expired_running"; sent: boolean }>();
  let n = 0;
  const store: AlertStore = {
    listConfirmedTerms: async () => terms.filter((t) => t.confirmed !== false),
    listSentAlerts: async () =>
      [...rows.values()]
        .filter((r) => r.kind !== "expired_running")
        .map((r) => ({ termId: r.termId, kind: r.kind as AlertKind })),
    listRunningLinks: async () => opts.running ?? [],
    getOrgChannels: async () => ({ slackWebhookUrl: opts.slackWebhookUrl ?? null, plan: opts.plan ?? "free" }),
    listOrgRecipients: async () => ["a@x.com", "b@x.com"],
    claimAlert: async (termId, _org, kind) => {
      const key = `${termId}:${kind}`;
      if (rows.has(key)) return false;
      const id = `alert-${++n}`;
      rows.set(key, { id, termId, kind, sent: false });
      return id;
    },
    markSent: async (id) => {
      for (const r of rows.values()) if (r.id === id) r.sent = true;
    },
    releaseClaim: async (id) => {
      for (const [k, r] of rows) if (r.id === id) rows.delete(k);
    },
  };
  return { store, rows };
}

function fakeMailer(fail = false) {
  const sent: MailMessage[] = [];
  const mailer: Mailer = {
    send: async (m) => {
      if (fail) throw new Error("boom");
      sent.push(m);
    },
  };
  return { mailer, sent };
}

function fakeSlack(fail = false) {
  const posts: { url: string; text: string }[] = [];
  const slack: SlackNotifier = {
    post: async (url, m) => {
      if (fail) throw new Error("slack down");
      posts.push({ url, text: m.text });
    },
  };
  return { slack, posts };
}

const term = (id: string, endDate: string | null, confirmed = true) => ({
  termId: id,
  assetId: `asset-${id}`,
  orgId: "org1",
  endDate,
  assetName: `Asset ${id}`,
  creatorName: "Cat",
  confirmed,
});

const deps = { appUrl: "https://app.test", from: "alerts@test.dev" };

describe("runAlertSweep", () => {
  it("sends d30, d14, d3 and expired at the right days", async () => {
    const cases: [string, AlertKind][] = [
      ["2027-01-09", "d30"],
      ["2026-12-24", "d14"],
      ["2026-12-13", "d3"],
      ["2026-12-01", "expired"],
    ];
    for (const [end, kind] of cases) {
      const { store, rows } = makeStore([term("t", end)]);
      const { mailer, sent } = fakeMailer();
      const r = await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today: "2026-12-10", ...deps });
      expect(r).toEqual({ sent: 1, skipped: 0, failed: 0, slackFailed: 0 });
      expect([...rows.values()][0]?.kind).toBe(kind);
      expect(sent[0]?.to).toEqual(["a@x.com", "b@x.com"]);
    }
  });

  it("sends nothing when no threshold is reached", async () => {
    const { store } = makeStore([term("t", "2027-06-01")]);
    const { mailer, sent } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today: "2026-12-10", ...deps });
    expect(r.sent).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it("does not resend on a second run the same day", async () => {
    const { store } = makeStore([term("t", "2026-12-20")]);
    const { mailer, sent } = fakeMailer();
    await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today: "2026-12-10", ...deps });
    const r = await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today: "2026-12-10", ...deps });
    expect(r).toEqual({ sent: 0, skipped: 0, failed: 0, slackFailed: 0 });
    expect(sent).toHaveLength(1);
  });

  it("counts a lost claim race as skipped", async () => {
    const { store } = makeStore([term("t", "2026-12-20")]);
    store.claimAlert = async () => false;
    const { mailer } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today: "2026-12-10", ...deps });
    expect(r).toEqual({ sent: 0, skipped: 1, failed: 0, slackFailed: 0 });
  });

  it("never alerts for unconfirmed terms", async () => {
    const { store } = makeStore([term("t", "2026-12-11", false)]);
    const { mailer, sent } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today: "2026-12-10", ...deps });
    expect(r.sent).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it("releases the claim on mailer failure so it retries", async () => {
    const { store, rows } = makeStore([term("t", "2026-12-11")]);
    const r = await runAlertSweep({
      store,
      mailer: fakeMailer(true).mailer,
      slack: fakeSlack().slack,
      today: "2026-12-10",
      ...deps,
    });
    expect(r).toEqual({ sent: 0, skipped: 0, failed: 1, slackFailed: 0 });
    expect(rows.size).toBe(0);
    const ok = fakeMailer();
    const r2 = await runAlertSweep({
      store,
      mailer: ok.mailer,
      slack: fakeSlack().slack,
      today: "2026-12-11",
      ...deps,
    });
    expect(r2.sent).toBe(1);
  });
});

describe("expired and still running", () => {
  const today = "2026-12-10";
  // Ended long ago, so no threshold alert besides "expired" (already sent below).
  const expired = term("t", "2026-11-01");
  const markExpiredSent = async (store: AlertStore) => {
    await store.claimAlert("t", "org1", "expired");
  };

  it("emails once for an expired term linked to an active ad", async () => {
    const { store, rows } = makeStore([expired], { running: [{ termId: "t", adCount: 2 }] });
    await markExpiredSent(store);
    const { mailer, sent } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today, ...deps });
    expect(r.sent).toBe(1);
    expect(sent[0]?.subject).toBe("Expired and still running: Asset t");
    expect([...rows.values()].some((x) => x.kind === "expired_running")).toBe(true);
  });

  it("sends nothing for paused-only links", async () => {
    const { store } = makeStore([expired], { running: [] });
    await markExpiredSent(store);
    const { mailer, sent } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today, ...deps });
    expect(r.sent).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it("does not send again on a second run", async () => {
    const { store } = makeStore([expired], { running: [{ termId: "t", adCount: 1 }] });
    await markExpiredSent(store);
    const { mailer, sent } = fakeMailer();
    const d = { store, mailer, slack: fakeSlack().slack, today, ...deps };
    await runAlertSweep(d);
    const r2 = await runAlertSweep(d);
    expect(r2).toEqual({ sent: 0, skipped: 1, failed: 0, slackFailed: 0 });
    expect(sent).toHaveLength(1);
  });

  it("does not flag a term that has not expired", async () => {
    const { store } = makeStore([term("t", "2026-12-20")], { running: [{ termId: "t", adCount: 1 }] });
    const { mailer, sent } = fakeMailer();
    await runAlertSweep({ store, mailer, slack: fakeSlack().slack, today, ...deps });
    expect(sent.every((m) => !m.subject.startsWith("Expired and still running"))).toBe(true);
  });
});

describe("slack delivery", () => {
  const url = "https://hooks.slack.com/services/T/B/x";
  const run = async (opts: { slackWebhookUrl: string | null; plan: PlanId }, failSlack = false) => {
    const { store, rows } = makeStore([term("t", "2026-12-11")], opts);
    const { slack, posts } = fakeSlack(failSlack);
    const r = await runAlertSweep({ store, mailer: fakeMailer().mailer, slack, today: "2026-12-10", ...deps });
    return { r, posts, rows };
  };

  it.each(["growth", "agency"] as PlanId[])("posts for %s", async (plan) => {
    const { posts, r } = await run({ slackWebhookUrl: url, plan });
    expect(posts).toHaveLength(1);
    expect(posts[0]?.url).toBe(url);
    expect(r.sent).toBe(1);
  });

  it.each(["free", "starter"] as PlanId[])("does not post for %s", async (plan) => {
    expect((await run({ slackWebhookUrl: url, plan })).posts).toHaveLength(0);
  });

  it("does not post without a webhook URL", async () => {
    expect((await run({ slackWebhookUrl: null, plan: "growth" })).posts).toHaveLength(0);
  });

  it("still marks the alert sent when Slack fails", async () => {
    const { r, rows } = await run({ slackWebhookUrl: url, plan: "growth" }, true);
    expect(r).toEqual({ sent: 1, skipped: 0, failed: 0, slackFailed: 1 });
    expect([...rows.values()][0]?.sent).toBe(true);
  });
});
