import { formatUsd, renewalPriceCents } from "@hourglass/core";

export type RenewalDraftInput = {
  creatorName: string;
  assetName: string;
  usageType: string;
  channels: string[];
  newStart: string;
  months: number;
  baseCents: number;
  usagePercent: number;
  orgName: string;
};

export type RenewalDraft = { subject: string; body: string; priceCents: number };

function formatChannels(channels: string[]): string {
  if (channels.length === 0) return "all channels";
  if (channels.length === 1) return channels[0] ?? "";
  return `${channels.slice(0, -1).join(", ")} and ${channels.at(-1)}`;
}

/** Builds the renewal email. Throws `RangeError` on an invalid price input. */
export function composeRenewalDraft(input: RenewalDraftInput): RenewalDraft {
  const { creatorName, assetName, usageType, channels, newStart, months, baseCents, usagePercent, orgName } = input;
  const priceCents = renewalPriceCents({ baseCents, usagePercent, months });
  const monthLabel = `${months} ${months === 1 ? "month" : "months"}`;
  const subject = `Renewing usage rights for ${assetName}`;
  const body = [
    `Hi ${creatorName},`,
    "",
    `We'd like to renew our usage rights for "${assetName}".`,
    "",
    `Usage type: ${usageType}`,
    `Channels: ${formatChannels(channels)}`,
    `New term: ${monthLabel} starting ${newStart}`,
    `Price: ${formatUsd(priceCents)}`,
    `Base ${formatUsd(baseCents)} × ${usagePercent}% usage × ${monthLabel}`,
    "",
    "Let us know if that works for you.",
    "",
    "Thanks,",
    orgName,
  ].join("\n");
  return { subject, body, priceCents };
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The later of the day after the old term ends and today (both `YYYY-MM-DD`). */
export function defaultNewStart(endDate: string | null, today: string): string {
  if (!endDate) return today;
  const next = addDays(endDate, 1);
  return next > today ? next : today;
}

export function mailtoHref(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
