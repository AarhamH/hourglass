import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { orgName } = await getCurrentOrg(supabase);
  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p>{orgName}</p>
    </div>
  );
}
