import { DashboardScreen } from "@/components/screens/dashboard-screen";
import { loadDashboardRows } from "@/lib/data/dashboard";
import { loadExposure } from "@/lib/data/exposure";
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
  const today = now.toISOString().slice(0, 10);
  const [rows, exposure] = await Promise.all([loadDashboardRows(session, today), loadExposure(session, today)]);
  return (
    <DashboardScreen
      rows={rows}
      orgName={session.orgName}
      dateLabel={DATE_LABEL.format(now)}
      exposure={{ totalCents: exposure.totalCents, dailyCents: exposure.dailyCents, count: exposure.items.length }}
    />
  );
}
