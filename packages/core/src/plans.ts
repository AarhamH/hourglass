export type PlanId = "free" | "starter" | "growth" | "agency";

export const PLANS: Record<
  PlanId,
  { label: string; priceUsd: number; assetLimit: number | null; slack: boolean; renewals: boolean }
> = {
  free: { label: "Free", priceUsd: 0, assetLimit: 10, slack: false, renewals: false },
  starter: { label: "Starter", priceUsd: 49, assetLimit: 50, slack: false, renewals: false },
  growth: { label: "Growth", priceUsd: 149, assetLimit: 250, slack: true, renewals: true },
  agency: { label: "Agency", priceUsd: 349, assetLimit: null, slack: true, renewals: true },
};

export function planAllows(plan: PlanId, feature: "slack" | "renewals"): boolean {
  return PLANS[plan][feature];
}

export function canAddAssets(plan: PlanId, current: number, adding: number): boolean {
  const limit = PLANS[plan].assetLimit;
  return limit === null || current + adding <= limit;
}

export function planFromSubscription(sub: { plan: string; status: string } | null): PlanId {
  if (!sub || (sub.status !== "active" && sub.status !== "trialing")) return "free";
  return sub.plan === "starter" || sub.plan === "growth" || sub.plan === "agency" ? sub.plan : "free";
}
