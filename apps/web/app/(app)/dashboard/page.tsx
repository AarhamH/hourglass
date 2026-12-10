import { DashboardScreen } from "@/components/screens/dashboard-screen";
import { loadDashboardRows } from "@/lib/data/dashboard";
import { getSession } from "@/lib/session";

const DATE_LABEL = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default async function DashboardPage() {
  const session = await getSession();
  const now = new Date();
  const rows = await loadDashboardRows(session, now.toISOString().slice(0, 10));
  return <DashboardScreen rows={rows} orgName={session.orgName} dateLabel={DATE_LABEL.format(now)} />;
}
