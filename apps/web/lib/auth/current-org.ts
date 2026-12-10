import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";

export type CurrentOrg = { userId: string; orgId: string; orgName: string | null; email: string };

export async function getCurrentOrg(supabase: SupabaseClient<Database>): Promise<CurrentOrg> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  const { data, error } = await supabase
    .from("members")
    .select("org_id, email")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Failed to load membership: ${error.message}`);
  if (!data) throw new Error("No org membership for user");
  const { data: org } = await supabase.from("orgs").select("name").eq("id", data.org_id).maybeSingle();
  return { userId: user.id, orgId: data.org_id, orgName: org?.name ?? null, email: data.email };
}
