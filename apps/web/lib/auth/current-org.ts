import { unwrapMaybe } from "@/lib/data/result";
import type { Db } from "@/lib/supabase/types";

export type CurrentOrg = { userId: string; orgId: string; orgName: string | null; email: string };

export async function getCurrentOrg(supabase: Db): Promise<CurrentOrg> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  const membership = unwrapMaybe(
    await supabase
      .from("members")
      .select("org_id, email")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    "Failed to load membership",
  );
  if (!membership) throw new Error("No org membership for user");
  const { data: org } = await supabase.from("orgs").select("name").eq("id", membership.org_id).maybeSingle();
  return { userId: user.id, orgId: membership.org_id, orgName: org?.name ?? null, email: membership.email };
}
