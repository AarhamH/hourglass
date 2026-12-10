export type SlackUrlResult = { ok: true; value: string | null } | { ok: false; error: string };

const PREFIX = "https://hooks.slack.com/services/";

/** Validates a Slack incoming-webhook URL. Empty input means "clear it". */
export function parseSlackWebhookUrl(raw: string): SlackUrlResult {
  const value = raw.trim();
  if (value === "") return { ok: true, value: null };
  if (!value.startsWith(PREFIX) || value.length === PREFIX.length || /\s/.test(value)) {
    return { ok: false, error: "Enter a Slack webhook URL starting with https://hooks.slack.com/services/." };
  }
  return { ok: true, value };
}
