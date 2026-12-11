"use client";

import { createContext, type ReactNode, useContext } from "react";
import { type Feature, type PlanId, planAllows } from "@hourglass/core";

const PlanContext = createContext<PlanId | null>(null);

/** Makes the org's plan available to `PlanGate` and `useFeature` anywhere below (set once in the app layout). */
export function PlanProvider({ plan, children }: { plan: PlanId; children: ReactNode }) {
  return <PlanContext.Provider value={plan}>{children}</PlanContext.Provider>;
}

/** The org's current plan. Throws outside a `PlanProvider` so a missing provider can't silently lock features. */
export function usePlan(): PlanId {
  const plan = useContext(PlanContext);
  if (plan === null) throw new Error("usePlan must be used inside a PlanProvider");
  return plan;
}

/** Whether the org's plan includes `feature`. */
export function useFeature(feature: Feature): boolean {
  return planAllows(usePlan(), feature);
}
