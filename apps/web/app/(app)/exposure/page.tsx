import { planAllows } from "@hourglass/core";
import { ExposureScreen } from "@/components/screens/exposure-screen";
import { loadExposure } from "@/lib/data/exposure";
import { loadOrgPlan } from "@/lib/data/plan";
import { getSession } from "@/lib/session";
import { saveDefaultFees, saveTermFees } from "./actions";

export default async function ExposurePage() {
  const session = await getSession();
  const [view, { plan }] = await Promise.all([
    loadExposure(session, new Date().toISOString().slice(0, 10)),
    loadOrgPlan(session),
  ]);
  return (
    <ExposureScreen
      view={view}
      allowed={planAllows(plan, "exposure")}
      saveDefaultFees={saveDefaultFees}
      saveTermFees={saveTermFees}
    />
  );
}
