/** Result of a fee form action, shown back in the form. */
export type FeeActionState = { ok: boolean; error?: string };

export const INITIAL_FEE_STATE: FeeActionState = { ok: false };

export type ParsedFees = { baseFeeCents: number; monthlyRatePercent: number };

const MAX_BASE_FEE_CENTS = 100_000_000; // $1M: anything larger is a typo

/** "$1,500", "1500.50" → cents. Null when blank, negative, too large or not a number. */
export function parseUsdToCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return cents <= MAX_BASE_FEE_CENTS ? cents : null;
}

/** "30", "30%", "12.5" → percent between 0 and 100, or null. */
export function parsePercent(input: string): number | null {
  const cleaned = input.replace(/[%\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return n <= 100 ? n : null;
}

/** Validates the base fee and monthly rate fields of a fee form. */
export function parseFees(
  baseFee: string,
  monthlyRate: string,
): { ok: true; value: ParsedFees } | { ok: false; error: string } {
  const baseFeeCents = parseUsdToCents(baseFee);
  if (baseFeeCents === null) return { ok: false, error: "Enter the base fee in dollars, e.g. 1500." };
  const monthlyRatePercent = parsePercent(monthlyRate);
  if (monthlyRatePercent === null) return { ok: false, error: "Enter the monthly rate as a percent from 0 to 100." };
  return { ok: true, value: { baseFeeCents, monthlyRatePercent } };
}

/** Cents → plain dollars for an input's default value: 150000 → "1500", 12345 → "123.45". */
export function centsToInput(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}
