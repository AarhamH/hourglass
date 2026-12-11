const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function monthIndex(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase());
}

function toIso(year: number, month: number, day: number): string | null {
  if (month < 0 || day < 1) return null;
  const d = new Date(Date.UTC(year, month, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month || d.getUTCDate() !== day) return null;
  return d.toISOString().slice(0, 10);
}

export function parseStartedRunning(text: string): string | null {
  const body = text.replace(/^.*?Started running on\s+/i, "").trim();
  const dmy = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/.exec(body);
  if (dmy) return toIso(Number(dmy[3]), monthIndex(dmy[2] ?? ""), Number(dmy[1]));
  const mdy = /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(body);
  if (mdy) return toIso(Number(mdy[3]), monthIndex(mdy[1] ?? ""), Number(mdy[2]));
  return null;
}

export function daysRunning(startIso: string, todayIso: string): number {
  const start = Date.parse(`${startIso}T00:00:00Z`);
  const today = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(today)) return 0;
  return Math.max(0, Math.floor((today - start) / 86_400_000) + 1);
}
