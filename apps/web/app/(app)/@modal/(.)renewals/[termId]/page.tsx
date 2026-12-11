import { notFound } from "next/navigation";
import { planAllows } from "@hourglass/core";
import { RenewalDialogScreen } from "@/components/screens/renewal-dialog-screen";
import { loadOrgPlan } from "@/lib/data/plan";
import { loadRenewalContext } from "@/lib/data/renewal";
import { routes } from "@/lib/routes";
import { getSession } from "@/lib/session";

/** `/renewals/[termId]` opened from inside the app: the same data as the page, shown as a dialog. */
export default async function RenewalDialogPage({ params }: { params: Promise<{ termId: string }> }) {
  const [{ termId }, session] = await Promise.all([params, getSession()]);
  const [context, { plan }] = await Promise.all([loadRenewalContext(session, termId), loadOrgPlan(session)]);
  if (!context) notFound();
  return (
    <RenewalDialogScreen
      path={routes.renewal(termId)}
      context={context}
      allowed={planAllows(plan, "renewals")}
      today={new Date().toISOString().slice(0, 10)}
    />
  );
}
