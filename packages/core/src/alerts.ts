import { daysUntil } from "./dates.ts";

export type AlertKind = "d30" | "d14" | "d3" | "expired";

export const ALERT_THRESHOLDS = [30, 14, 3] as const;

const URGENCY: AlertKind[] = ["d30", "d14", "d3", "expired"];

export function dueAlert({
  endDate,
  today,
  alreadySent,
}: {
  endDate: string | null;
  today: string;
  alreadySent: AlertKind[];
}): AlertKind | null {
  if (endDate === null) return null;
  const days = daysUntil(endDate, today);
  let kind: AlertKind | null = null;
  if (days < 0) {
    kind = "expired";
  } else {
    for (const t of ALERT_THRESHOLDS) {
      if (days <= t) kind = `d${t}`;
    }
  }
  if (kind === null) return null;
  const rank = URGENCY.indexOf(kind);
  if (alreadySent.some((k) => URGENCY.indexOf(k) >= rank)) return null;
  return kind;
}

export function planAlerts(
  terms: { id: string; endDate: string | null; confirmed: boolean }[],
  sent: Record<string, AlertKind[]>,
  today: string,
): { termId: string; kind: AlertKind }[] {
  const out: { termId: string; kind: AlertKind }[] = [];
  for (const t of terms) {
    if (!t.confirmed) continue;
    const kind = dueAlert({ endDate: t.endDate, today, alreadySent: sent[t.id] ?? [] });
    if (kind) out.push({ termId: t.id, kind });
  }
  return out;
}
