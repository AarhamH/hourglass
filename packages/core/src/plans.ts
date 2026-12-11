export type PlanId = "free" | "starter" | "growth" | "agency";

/** Plans from cheapest to most expensive. A plan includes every feature of the plans before it. */
export const PLAN_ORDER: readonly PlanId[] = ["free", "starter", "growth", "agency"];

export const PLANS: Record<PlanId, { label: string; priceUsd: number; assetLimit: number | null }> = {
  free: { label: "Free", priceUsd: 0, assetLimit: 10 },
  starter: { label: "Starter", priceUsd: 49, assetLimit: 50 },
  growth: { label: "Growth", priceUsd: 149, assetLimit: 250 },
  agency: { label: "Agency", priceUsd: 349, assetLimit: null },
};

export type FeatureDef = { label: string; minPlan: PlanId };

/** Keeps the feature keys literal while typing each `minPlan` as any `PlanId`, so it can be changed freely. */
function defineFeatures<K extends string>(features: Record<K, FeatureDef>): Record<K, FeatureDef> {
  return features;
}

/**
 * Every plan-gated feature and the cheapest plan that includes it. This is the single switch for
 * paid vs free: set `minPlan: "free"` to make a feature free, or a paid plan to gate it. The server
 * checks (`planAllows`), the plan cards and the in-app paid-feature marks all read from here.
 */
export const FEATURES = defineFeatures({
  slack: { label: "Slack alerts", minPlan: "growth" },
  renewals: { label: "Renewal workflow", minPlan: "growth" },
  exposure: { label: "Exposure breakdown", minPlan: "growth" },
});

export type Feature = keyof typeof FEATURES;

/** Feature keys in registry order (typed, unlike `Object.keys`). */
export const FEATURE_KEYS = Object.keys(FEATURES).filter((k): k is Feature => k in FEATURES);

function rank(plan: PlanId): number {
  return PLAN_ORDER.indexOf(plan);
}

export function planAllows(plan: PlanId, feature: Feature): boolean {
  return rank(plan) >= rank(FEATURES[feature].minPlan);
}

/** Whether any plan lacks the feature (i.e. it isn't on the free plan). */
export function isPaidFeature(feature: Feature): boolean {
  return FEATURES[feature].minPlan !== "free";
}

/** The plans that include `feature`, cheapest first. */
export function plansWithFeature(feature: Feature): PlanId[] {
  return PLAN_ORDER.filter((plan) => planAllows(plan, feature));
}

export function canAddAssets(plan: PlanId, current: number, adding: number): boolean {
  const limit = PLANS[plan].assetLimit;
  return limit === null || current + adding <= limit;
}

export function planFromSubscription(sub: { plan: string; status: string } | null): PlanId {
  if (!sub || (sub.status !== "active" && sub.status !== "trialing")) return "free";
  return sub.plan === "starter" || sub.plan === "growth" || sub.plan === "agency" ? sub.plan : "free";
}
