import { describe, expect, it } from "vitest";
import type { PlanId } from "@hourglass/core";
import { buildDigest, runDigest, type DigestStore, type DigestTerm } from "./handler.ts";

const today = "2026-12-10";
const term = (id: string, endDate: string | null, assetId = `a-${id}`): DigestTerm => ({
  termId: id,
  assetId,
  assetName: `Asset ${id}`,
  creatorName: "Cat",
  endDate,
});

describe("buildDigest", () => {
  it("classifies at the 14-day boundary", () => {
    const d = buildDigest({
      terms: [term("in14", "2026-12-24"), term("in15", "2026-12-25"), term("today", today), term("null", null)],
      running: [],
      today,
    });
    expect(d.expiringSoon.map((i) => i.termId)).toEqual(["today", "in14"]);
    expect(d.okCount).toBe(2);
  });

  it("separates expired-and-running from expired-only", () => {
    const d = buildDigest({
      terms: [term("run", "2026-12-09"), term("old", "2026-12-01")],
      running: [{ assetId: "a-run", activeAdCount: 3 }],
      today,
    });
    expect(d.expiredRunning.map((i) => [i.termId, i.activeAdCount])).toEqual([["run", 3]]);
    expect(d.expired.map((i) => i.termId)).toEqual(["old"]);
  });

  it("sorts each list by end date", () => {
    const d = buildDigest({
      terms: [term("b", "2026-12-20"), term("a", "2026-12-12"), term("x", "2026-11-30"), term("y", "2026-11-01")],
      running: [],
      today,
    });
    expect(d.expiringSoon.map((i) => i.termId)).toEqual(["a", "b"]);
    expect(d.expired.map((i) => i.termId)).toEqual(["y", "x"]);
  });
});

type OrgFx = { id: string; plan: PlanId; slack: string | null; terms: DigestTerm[]; to: string[] };

function fakes(orgs: OrgFx[], failFor: string[] = []) {
  const store: DigestStore = {
    listOrgs: async () => orgs.map((o) => ({ orgId: o.id, orgName: o.id, slackWebhookUrl: o.slack, plan: o.plan })),
    listOrgTerms: async (id) => orgs.find((o) => o.id === id)?.terms ?? [],
    listOrgRunning: async () => [],
    listOrgRecipients: async (id) => orgs.find((o) => o.id === id)?.to ?? [],
  };
  const mails: { to: string[]; subject: string }[] = [];
  const slacks: string[] = [];
  const mailer = {
    async send(m: { to: string[]; subject: string }) {
      if (failFor.includes(m.to[0] ?? "")) throw new Error("boom");
      mails.push(m);
    },
  };
  const slack = {
    async post(url: string) {
      slacks.push(url);
    },
  };
  const run = () => runDigest({ store, mailer, slack, today, appUrl: "https://app.test", from: "a@b.c" });
  return { run, mails, slacks };
}

const hook = "https://hooks.slack.com/x";

describe("runDigest", () => {
  it("skips an empty org", async () => {
    const f = fakes([{ id: "o1", plan: "growth", slack: hook, terms: [term("ok", "2027-06-01")], to: ["a@x"] }]);
    expect(await f.run()).toEqual({ sent: 0, skipped: 1, failed: 0 });
    expect(f.mails).toHaveLength(0);
  });

  it("emails all recipients", async () => {
    const f = fakes([{ id: "o1", plan: "starter", slack: null, terms: [term("e", "2026-12-01")], to: ["a@x", "b@x"] }]);
    expect(await f.run()).toEqual({ sent: 1, skipped: 0, failed: 0 });
    expect(f.mails[0]?.to).toEqual(["a@x", "b@x"]);
    expect(f.mails[0]?.subject).toBe("Hourglass weekly: 1 need attention");
  });

  it("sends Slack only for plans that allow it and with a url", async () => {
    const t = [term("e", "2026-12-01")];
    const f = fakes([
      { id: "s", plan: "starter", slack: hook, terms: t, to: ["s@x"] },
      { id: "g", plan: "growth", slack: hook + "g", terms: t, to: ["g@x"] },
      { id: "n", plan: "agency", slack: null, terms: t, to: ["n@x"] },
      { id: "a", plan: "agency", slack: hook + "a", terms: t, to: ["a@x"] },
    ]);
    await f.run();
    expect(f.slacks).toEqual([hook + "g", hook + "a"]);
  });

  it("counts a mailer failure and continues", async () => {
    const t = [term("e", "2026-12-01")];
    const f = fakes(
      [
        { id: "o1", plan: "growth", slack: hook, terms: t, to: ["bad@x"] },
        { id: "o2", plan: "growth", slack: null, terms: t, to: ["good@x"] },
      ],
      ["bad@x"],
    );
    expect(await f.run()).toEqual({ sent: 1, skipped: 0, failed: 1 });
    expect(f.mails.map((m) => m.to[0])).toEqual(["good@x"]);
    expect(f.slacks).toEqual([]);
  });
});
