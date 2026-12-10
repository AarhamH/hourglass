import { describe, expect, it } from "vitest";
import { parseSlackWebhookUrl } from "./slack-url";

describe("parseSlackWebhookUrl", () => {
  it("treats blank as clear", () => {
    expect(parseSlackWebhookUrl("  ")).toEqual({ ok: true, value: null });
  });
  it("accepts a Slack services URL", () => {
    const url = "https://hooks.slack.com/services/T0/B0/xyz";
    expect(parseSlackWebhookUrl(` ${url} `)).toEqual({ ok: true, value: url });
  });
  it.each([
    "http://hooks.slack.com/services/T/B/x",
    "https://example.com/services/T/B/x",
    "https://hooks.slack.com/services/",
    "https://hooks.slack.com.evil.com/services/T/B/x",
    "https://hooks.slack.com/services/T B",
  ])("rejects %s", (raw) => {
    expect(parseSlackWebhookUrl(raw).ok).toBe(false);
  });
});
