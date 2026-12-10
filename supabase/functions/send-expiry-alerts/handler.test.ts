import { describe, expect, it } from "vitest";
import type { AlertKind } from "@hourglass/core";
import { runAlertSweep, type AlertStore, type ConfirmedTerm } from "./handler.ts";
import type { Mailer, MailMessage } from "./resend.ts";

function makeStore(terms: (ConfirmedTerm & { confirmed?: boolean })[]) {
  const rows = new Map<string, { id: string; termId: string; kind: AlertKind; sent: boolean }>();
  let n = 0;
  const store: AlertStore = {
    listConfirmedTerms: async () => terms.filter((t) => t.confirmed !== false),
    listSentAlerts: async () => [...rows.values()].map((r) => ({ termId: r.termId, kind: r.kind })),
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

const term = (id: string, endDate: string | null, confirmed = true) => ({
  termId: id,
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
      const r = await runAlertSweep({ store, mailer, today: "2026-12-10", ...deps });
      expect(r).toEqual({ sent: 1, skipped: 0, failed: 0 });
      expect([...rows.values()][0]?.kind).toBe(kind);
      expect(sent[0]?.to).toEqual(["a@x.com", "b@x.com"]);
    }
  });

  it("sends nothing when no threshold is reached", async () => {
    const { store } = makeStore([term("t", "2027-06-01")]);
    const { mailer, sent } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, today: "2026-12-10", ...deps });
    expect(r.sent).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it("does not resend on a second run the same day", async () => {
    const { store } = makeStore([term("t", "2026-12-20")]);
    const { mailer, sent } = fakeMailer();
    await runAlertSweep({ store, mailer, today: "2026-12-10", ...deps });
    const r = await runAlertSweep({ store, mailer, today: "2026-12-10", ...deps });
    expect(r).toEqual({ sent: 0, skipped: 0, failed: 0 });
    expect(sent).toHaveLength(1);
  });

  it("counts a lost claim race as skipped", async () => {
    const { store } = makeStore([term("t", "2026-12-20")]);
    store.claimAlert = async () => false;
    const { mailer } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, today: "2026-12-10", ...deps });
    expect(r).toEqual({ sent: 0, skipped: 1, failed: 0 });
  });

  it("never alerts for unconfirmed terms", async () => {
    const { store } = makeStore([term("t", "2026-12-11", false)]);
    const { mailer, sent } = fakeMailer();
    const r = await runAlertSweep({ store, mailer, today: "2026-12-10", ...deps });
    expect(r.sent).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it("releases the claim on mailer failure so it retries", async () => {
    const { store, rows } = makeStore([term("t", "2026-12-11")]);
    const r = await runAlertSweep({ store, mailer: fakeMailer(true).mailer, today: "2026-12-10", ...deps });
    expect(r).toEqual({ sent: 0, skipped: 0, failed: 1 });
    expect(rows.size).toBe(0);
    const ok = fakeMailer();
    const r2 = await runAlertSweep({ store, mailer: ok.mailer, today: "2026-12-11", ...deps });
    expect(r2.sent).toBe(1);
  });
});
