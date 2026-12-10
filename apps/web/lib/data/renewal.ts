import type { Session } from "@/lib/session";
import { unwrapMaybe } from "./result";

export type RenewalContext = {
  termId: string;
  usageType: string;
  channels: string[];
  startDate: string | null;
  endDate: string | null;
  feeBasis: string | null;
  assetName: string;
  creatorName: string;
  creatorHandle: string | null;
  creatorEmail: string | null;
  orgName: string;
};

/** The confirmed term with its asset, creator and org names, or null when missing, foreign or unconfirmed. */
export async function loadRenewalContext(
  { supabase, orgId, orgName }: Pick<Session, "supabase" | "orgId" | "orgName">,
  termId: string,
): Promise<RenewalContext | null> {
  const label = "Failed to load renewal";
  const term = unwrapMaybe(
    await supabase
      .from("rights_terms")
      .select("id, contract_id, asset_id, usage_type, channels, start_date, end_date, fee_basis")
      .eq("org_id", orgId)
      .eq("id", termId)
      .not("confirmed_at", "is", null)
      .maybeSingle(),
    label,
  );
  if (!term) return null;

  const assetQuery = supabase.from("assets").select("name, creator_id").eq("org_id", orgId);
  const scoped = term.asset_id ? assetQuery.eq("id", term.asset_id) : assetQuery.eq("contract_id", term.contract_id);
  const asset = unwrapMaybe(await scoped.limit(1).maybeSingle(), label);

  let creatorId = asset?.creator_id ?? null;
  if (!creatorId) {
    const contract = unwrapMaybe(
      await supabase
        .from("contracts")
        .select("creator_id")
        .eq("org_id", orgId)
        .eq("id", term.contract_id)
        .maybeSingle(),
      label,
    );
    creatorId = contract?.creator_id ?? null;
  }
  const creator = creatorId
    ? unwrapMaybe(
        await supabase
          .from("creators")
          .select("name, handle, email")
          .eq("org_id", orgId)
          .eq("id", creatorId)
          .maybeSingle(),
        label,
      )
    : null;

  return {
    termId: term.id,
    usageType: term.usage_type,
    channels: term.channels,
    startDate: term.start_date,
    endDate: term.end_date,
    feeBasis: term.fee_basis,
    assetName: asset?.name ?? "this asset",
    creatorName: creator?.name ?? "there",
    creatorHandle: creator?.handle ?? null,
    creatorEmail: creator?.email ?? null,
    orgName: orgName ?? "",
  };
}
