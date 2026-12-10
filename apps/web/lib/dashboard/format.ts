/** Human wording for days until a licence ends: "12d", "Today", "163d ago". */
export function formatDaysLeft(daysLeft: number | null): string {
  if (daysLeft === null) return "–";
  if (daysLeft === 0) return "Today";
  return daysLeft > 0 ? `${daysLeft}d` : `${-daysLeft}d ago`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-22" -> "22 Dec 2026". Parsed by hand so the result never shifts with time zone. */
export function formatDate(iso: string | null): string {
  if (!iso) return "–";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : iso;
}
