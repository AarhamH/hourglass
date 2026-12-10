import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/session";
import { fakeSupabase } from "@/test/fake-supabase";
import { loadSettings } from "./settings";

describe("loadSettings", () => {
  it("combines plan, asset count and Slack URL, scoped to the org", async () => {
    const db = fakeSupabase({
      subscriptions: [{ data: null, error: null }],
      assets: [{ data: null, error: null, count: 7 }],
      orgs: [{ data: { slack_webhook_url: "https://hooks.slack.com/services/a" }, error: null }],
    });
    const s = await loadSettings({ supabase: db, orgId: "o1" } as unknown as Session);
    expect(s).toEqual({
      plan: { plan: "free", customerId: null, status: null, currentPeriodEnd: null },
      assetCount: 7,
      slackWebhookUrl: "https://hooks.slack.com/services/a",
    });
    expect(db.calls.find((c) => c.table === "assets")?.ops).toContainEqual(["eq", ["org_id", "o1"]]);
    expect(db.calls.find((c) => c.table === "orgs")?.ops).toContainEqual(["eq", ["id", "o1"]]);
  });
});
