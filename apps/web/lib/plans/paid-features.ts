import { type Feature, PLANS, plansWithFeature } from "@hourglass/core";

/** "Growth", "Growth and Agency", "Starter, Growth and Agency". */
export function joinPlanNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** The plans that include `feature`, as readable text, e.g. "Growth and Agency". */
export function featurePlanNames(feature: Feature): string {
  return joinPlanNames(plansWithFeature(feature).map((plan) => PLANS[plan].label));
}
