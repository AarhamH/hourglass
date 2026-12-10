import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { LegalNotice } from "@/components/legal-notice";
import { Button } from "@/components/ui/button";
import { TermReviewForm } from "@/components/contracts/term-review-form";
import { confirmAllUnchangedAction } from "./actions";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { orgId } = await getCurrentOrg(supabase);
  const { data: contract } = await supabase
    .from("contracts")
    .select("id, file_name, creator_id")
    .eq("id", id)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!contract) notFound();

  const { data: creator } = contract.creator_id
    ? await supabase.from("creators").select("name, handle").eq("id", contract.creator_id).maybeSingle()
    : { data: null };
  const { data: assets } = await supabase
    .from("assets")
    .select("id, name")
    .eq("org_id", orgId)
    .eq("contract_id", id);
  const { data: terms } = await supabase
    .from("rights_terms")
    .select(
      "id, contract_id, asset_id, usage_type, channels, start_date, end_date, exclusivity, exclusivity_scope, fee_basis, source_quote, source_page, confirmed_by, confirmed_at",
    )
    .eq("org_id", orgId)
    .eq("contract_id", id)
    .order("created_at", { ascending: true });
  const { data: members } = await supabase.from("members").select("user_id, email").eq("org_id", orgId);
  const emailById = new Map((members ?? []).map((m) => [m.user_id, m.email]));
  const unconfirmed = (terms ?? []).filter((t) => t.confirmed_by === null).length;

  return (
    <div className="flex flex-col gap-6">
      <LegalNotice />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Review terms</h1>
          <p className="text-muted-foreground text-sm">
            {contract.file_name}
            {creator ? ` - ${creator.name}${creator.handle ? ` (${creator.handle})` : ""}` : ""}
          </p>
        </div>
        {unconfirmed > 0 ? (
          <form action={confirmAllUnchangedAction}>
            <input type="hidden" name="contract_id" value={id} />
            <Button type="submit" variant="outline">
              Confirm all unchanged ({unconfirmed})
            </Button>
          </form>
        ) : null}
      </div>
      {(terms ?? []).map((t) => (
        <TermReviewForm
          key={t.id}
          term={t}
          assets={assets ?? []}
          confirmedByEmail={t.confirmed_by ? (emailById.get(t.confirmed_by) ?? null) : null}
        />
      ))}
    </div>
  );
}
