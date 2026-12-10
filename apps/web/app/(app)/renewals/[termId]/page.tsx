import { notFound } from "next/navigation";
import { planAllows } from "@hourglass/core";
import { RenewalScreen } from "@/components/screens/renewal-screen";
import { loadOrgPlan } from "@/lib/data/plan";
import { loadRenewalContext } from "@/lib/data/renewal";
import { getSession } from "@/lib/session";

export default async function RenewalPage({ params }: { params: Promise<{ termId: string }> }) {
  const [{ termId }, session] = await Promise.all([params, getSession()]);
  const [context, { plan }] = await Promise.all([loadRenewalContext(session, termId), loadOrgPlan(session)]);
  if (!context) notFound();
  return (
    <RenewalScreen
      context={context}
      allowed={planAllows(plan, "renewals")}
      today={new Date().toISOString().slice(0, 10)}
    />
  );
}
