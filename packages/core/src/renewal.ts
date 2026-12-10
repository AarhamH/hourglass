export function renewalPriceCents({
  baseCents,
  usagePercent,
  months,
}: {
  baseCents: number;
  usagePercent: number;
  months: number;
}): number {
  if (!Number.isInteger(baseCents) || baseCents < 0) throw new RangeError("baseCents must be a non-negative integer");
  if (!(usagePercent >= 0 && usagePercent <= 100)) throw new RangeError("usagePercent must be between 0 and 100");
  if (!Number.isInteger(months) || months < 1) throw new RangeError("months must be an integer >= 1");
  return Math.round(((baseCents * usagePercent) / 100) * months);
}

export function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}
