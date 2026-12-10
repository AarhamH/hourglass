export type SlackNotifier = {
  post(webhookUrl: string, message: { text: string }): Promise<void>;
};

export type FetchLike = (
  input: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

const SLACK_PREFIX = "https://hooks.slack.com/";

export class WebhookSlackNotifier implements SlackNotifier {
  constructor(private readonly fetchImpl: FetchLike = (url, init) => fetch(url, init)) {}

  async post(webhookUrl: string, message: { text: string }): Promise<void> {
    if (!webhookUrl.startsWith(SLACK_PREFIX)) throw new Error("Invalid Slack webhook URL");
    const res = await this.fetchImpl(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });
    if (!res.ok) throw new Error(`Slack error ${res.status}: ${await res.text()}`);
  }
}

export type SlackAlertInput = {
  kind: "d30" | "d14" | "d3" | "expired" | "expired_running";
  assetName: string;
  creatorName: string;
  endDate: string;
  daysLeft: number;
  adCount: number;
  dashboardUrl: string;
};

export function formatSlackAlert(p: SlackAlertInput): { text: string } {
  const link = `<${p.dashboardUrl}|Open Hourglass>`;
  let line: string;
  if (p.kind === "expired_running") {
    line = `Expired and still running: ${p.assetName} by ${p.creatorName} expired on ${p.endDate} and ${p.adCount} active ${p.adCount === 1 ? "ad uses" : "ads use"} it. Pause the ads or renew.`;
  } else if (p.kind === "expired") {
    line = `Usage rights for ${p.assetName} by ${p.creatorName} expired on ${p.endDate}.`;
  } else {
    line = `Usage rights for ${p.assetName} by ${p.creatorName} expire in ${p.daysLeft} ${p.daysLeft === 1 ? "day" : "days"} (${p.endDate}).`;
  }
  return { text: `${line} ${link}` };
}
