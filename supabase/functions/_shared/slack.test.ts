import { describe, expect, it } from "vitest";
import { WebhookSlackNotifier, formatSlackAlert, type FetchLike } from "./slack.ts";

const URL_OK = "https://hooks.slack.com/services/T/B/x";

describe("WebhookSlackNotifier", () => {
  it("posts a JSON body", async () => {
    const calls: Parameters<FetchLike>[] = [];
    const n = new WebhookSlackNotifier(async (...a) => {
      calls.push(a);
      return { ok: true, status: 200, text: async () => "ok" };
    });
    await n.post(URL_OK, { text: "hi" });
    expect(calls[0]?.[0]).toBe(URL_OK);
    expect(calls[0]?.[1].method).toBe("POST");
    expect(JSON.parse(calls[0]?.[1].body ?? "")).toEqual({ text: "hi" });
  });

  it("throws on non-2xx", async () => {
    const n = new WebhookSlackNotifier(async () => ({ ok: false, status: 500, text: async () => "bad" }));
    await expect(n.post(URL_OK, { text: "hi" })).rejects.toThrow("Slack error 500");
  });

  it("rejects non-Slack URLs without calling fetch", async () => {
    let called = false;
    const n = new WebhookSlackNotifier(async () => {
      called = true;
      return { ok: true, status: 200, text: async () => "" };
    });
    await expect(n.post("https://evil.test/hook", { text: "x" })).rejects.toThrow();
    expect(called).toBe(false);
  });
});

describe("formatSlackAlert", () => {
  const base = {
    assetName: "Reel",
    creatorName: "Cat",
    endDate: "2026-12-01",
    daysLeft: 0,
    adCount: 2,
    dashboardUrl: "https://app.test/dashboard",
  };
  it("formats expired_running with a Slack link", () => {
    const { text } = formatSlackAlert({ ...base, kind: "expired_running" });
    expect(text).toContain("Expired and still running: Reel");
    expect(text).toContain("2 active ads");
    expect(text).toContain("<https://app.test/dashboard|Open Hourglass>");
  });
  it("formats expiring", () => {
    expect(formatSlackAlert({ ...base, kind: "d3", daysLeft: 3 }).text).toContain("expire in 3 days");
  });
});
