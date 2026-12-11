import type { ReactNode } from "react";
import { PlanProvider } from "@/components/common/plan-context";
import { AppShell } from "@/components/layout/app-shell";
import { loadOrgPlan } from "@/lib/data/plan";
import { getSession } from "@/lib/session";

/**
 * `modal` is the `@modal` slot: intercepted routes (renewals, contract upload) render there as dialogs.
 * The org's plan is provided once here, so any `PlanGate` below can lock paid features.
 */
export default async function AppLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  const session = await getSession();
  const { plan } = await loadOrgPlan(session);
  return (
    <PlanProvider plan={plan}>
      <AppShell email={session.email}>
        {children}
        {modal}
      </AppShell>
    </PlanProvider>
  );
}
