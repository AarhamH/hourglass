import type { DashboardRow } from "./rows";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** One friendly sentence describing what needs attention, for the dashboard banner. */
export function summaryLine(rows: DashboardRow[]): string {
  if (rows.length === 0) return "Upload a signed contract to start the clock.";
  const confirmed = rows.filter((r) => r.confirmed);
  const expired = confirmed.filter((r) => r.status === "expired").length;
  const expiring = confirmed.filter((r) => r.status === "expiring").length;
  const unconfirmed = rows.length - confirmed.length;
  const upcoming = confirmed
    .map((r) => r.daysLeft)
    .filter((d): d is number => d !== null && d >= 0)
    .sort((a, b) => a - b)[0];

  const parts: string[] = [];
  if (expired > 0) parts.push(`${plural(expired, "ad needs", "ads need")} pulling.`);
  if (expiring > 0) parts.push(`${plural(expiring, "licence is", "licences are")} ending soon.`);
  if (upcoming !== undefined) {
    parts.push(upcoming === 0 ? "A licence ends today." : `Next licence ends in ${plural(upcoming, "day", "days")}.`);
  }
  if (unconfirmed > 0) parts.push(`${plural(unconfirmed, "term is", "terms are")} waiting for review.`);
  return parts.length > 0 ? parts.join(" ") : "Everything is in licence. Nothing needs you today.";
}
