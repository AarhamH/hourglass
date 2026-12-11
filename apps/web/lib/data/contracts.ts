import { z } from "zod";
import { buildContractList, type ContractListItem } from "@/lib/contracts/contract-list";
import type { Row } from "@/lib/db/types";
import type { Session } from "@/lib/session";
import { unwrap, unwrapMaybe } from "./result";

export async function listContracts({ supabase, orgId }: Session): Promise<ContractListItem[]> {
  const [contracts, creators, terms] = await Promise.all([
    supabase
      .from("contracts")
      .select("id, file_name, extraction_status, created_at, creator_id")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
    supabase.from("creators").select("id, name").eq("org_id", orgId),
    supabase.from("rights_terms").select("contract_id, confirmed_by").eq("org_id", orgId),
  ]);
  const label = "Failed to load contracts";
  return buildContractList({
    contracts: unwrap(contracts, label),
    creators: unwrap(creators, label),
    terms: unwrap(terms, label),
  });
}

const REVIEW_TERM_COLUMNS =
  "id, contract_id, asset_id, usage_type, channels, start_date, end_date, exclusivity, exclusivity_scope, fee_basis, source_quote, source_page, confirmed_by, confirmed_at";

export type ReviewTerm = Pick<
  Row<"rights_terms">,
  | "id"
  | "contract_id"
  | "asset_id"
  | "usage_type"
  | "channels"
  | "start_date"
  | "end_date"
  | "exclusivity"
  | "exclusivity_scope"
  | "fee_basis"
  | "source_quote"
  | "source_page"
  | "confirmed_by"
  | "confirmed_at"
> & { confirmedByEmail: string | null };

export type AssetOption = Pick<Row<"assets">, "id" | "name">;

export type ContractReview = {
  contract: Pick<Row<"contracts">, "id" | "file_name" | "extraction_status">;
  creator: Pick<Row<"creators">, "name" | "handle"> | null;
  assets: AssetOption[];
  terms: ReviewTerm[];
  unconfirmedCount: number;
};

/** Everything the review screen needs, or null if the contract isn't in this org. */
export async function loadContractReview(
  { supabase, orgId }: Session,
  contractId: string,
): Promise<ContractReview | null> {
  // A malformed id can't match any contract; Postgres would reject it as invalid uuid input.
  if (!z.uuid().safeParse(contractId).success) return null;
  const label = "Failed to load contract review";
  const contract = unwrapMaybe(
    await supabase
      .from("contracts")
      .select("id, file_name, creator_id, extraction_status")
      .eq("id", contractId)
      .eq("org_id", orgId)
      .maybeSingle(),
    label,
  );
  if (!contract) return null;

  const [creator, assets, terms, members] = await Promise.all([
    contract.creator_id
      ? supabase.from("creators").select("name, handle").eq("id", contract.creator_id).eq("org_id", orgId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from("assets").select("id, name").eq("org_id", orgId).eq("contract_id", contractId),
    supabase
      .from("rights_terms")
      .select(REVIEW_TERM_COLUMNS)
      .eq("org_id", orgId)
      .eq("contract_id", contractId)
      .order("created_at", { ascending: true }),
    supabase.from("members").select("user_id, email").eq("org_id", orgId),
  ]);

  const emailById = new Map(unwrap(members, label).map((m) => [m.user_id, m.email]));
  const reviewTerms = unwrap(terms, label).map((t) => ({
    ...t,
    confirmedByEmail: t.confirmed_by ? (emailById.get(t.confirmed_by) ?? null) : null,
  }));

  return {
    contract: { id: contract.id, file_name: contract.file_name, extraction_status: contract.extraction_status },
    creator: unwrapMaybe(creator, label),
    assets: unwrap(assets, label),
    terms: reviewTerms,
    unconfirmedCount: reviewTerms.filter((t) => t.confirmed_by === null).length,
  };
}

export type UnconfirmedTerm = Pick<
  Row<"rights_terms">,
  | "id"
  | "asset_id"
  | "usage_type"
  | "channels"
  | "start_date"
  | "end_date"
  | "exclusivity"
  | "exclusivity_scope"
  | "fee_basis"
>;

/** Unconfirmed terms of a contract, with exactly the fields `confirmTerm` accepts as edits. */
export async function listUnconfirmedTerms(
  { supabase, orgId }: Session,
  contractId: string,
): Promise<UnconfirmedTerm[]> {
  return unwrap(
    await supabase
      .from("rights_terms")
      .select("id, asset_id, usage_type, channels, start_date, end_date, exclusivity, exclusivity_scope, fee_basis")
      .eq("org_id", orgId)
      .eq("contract_id", contractId)
      .is("confirmed_by", null),
    "terms load failed",
  );
}
