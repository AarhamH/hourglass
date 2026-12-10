const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export function parseIsoDate(s: string): number {
  const m = ISO.exec(s);
  if (!m) throw new Error(`Invalid ISO date: ${s}`);
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    throw new Error(`Invalid ISO date: ${s}`);
  }
  return ms;
}

export function daysUntil(endDate: string, today: string): number {
  return Math.round((parseIsoDate(endDate) - parseIsoDate(today)) / MS_PER_DAY);
}
