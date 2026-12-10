import type { SupabaseClient } from "@supabase/supabase-js";
import type { RightsExtraction } from "@hourglass/schema";
import type { Database } from "@/lib/db/database.types";

export type TermInsert = {
  org_id: string;
  contract_id: string;
  asset_id: string | null;
  usage_type: "organic" | "paid" | "whitelisting";
  channels: string[];
  start_date: string | null;
  end_date: string | null;
  exclusivity: boolean;
  exclusivity_scope: string | null;
  fee_basis: string | null;
  source_quote: string;
  source_page: number;
  confirmed_by: null;
  confirmed_at: null;
};

export interface ExtractionDb {
  upsertCreator(input: { orgId: string; name: string; handle: string | null }): Promise<{ id: string }>;
  insertAssets(
    rows: { orgId: string; contractId: string; creatorId: string; name: string }[],
  ): Promise<{ id: string; name: string }[]>;
  insertTerms(rows: TermInsert[]): Promise<void>;
  markContractExtracted(input: { contractId: string; creatorId: string }): Promise<void>;
}

export async function persistExtraction(
  db: ExtractionDb,
  args: { orgId: string; contractId: string; extraction: RightsExtraction },
): Promise<void> {
  const { orgId, contractId, extraction } = args;
  const creator = await db.upsertCreator({
    orgId,
    name: extraction.creator.name,
    handle: extraction.creator.handle,
  });
  const names = [...new Set(extraction.assets.map((a) => a.name))];
  const assets = names.length
    ? await db.insertAssets(names.map((name) => ({ orgId, contractId, creatorId: creator.id, name })))
    : [];
  const byName = new Map(assets.map((a) => [a.name, a.id]));
  await db.insertTerms(
    extraction.terms.map((t) => ({
      org_id: orgId,
      contract_id: contractId,
      asset_id: t.asset_name ? (byName.get(t.asset_name) ?? null) : null,
      usage_type: t.usage_type,
      channels: t.channels,
      start_date: t.start_date,
      end_date: t.end_date,
      exclusivity: t.exclusivity,
      exclusivity_scope: t.exclusivity_scope,
      fee_basis: t.fee_basis,
      source_quote: t.source_quote,
      source_page: t.source_page,
      confirmed_by: null,
      confirmed_at: null,
    })),
  );
  await db.markContractExtracted({ contractId, creatorId: creator.id });
}

export function supabaseExtractionDb(supabase: SupabaseClient<Database>): ExtractionDb {
  return {
    async upsertCreator({ orgId, name, handle }) {
      if (handle === null) {
        const { data, error } = await supabase
          .from("creators")
          .insert({ org_id: orgId, name, handle: null })
          .select("id")
          .single();
        if (error) throw new Error(`creator insert failed: ${error.message}`);
        return data;
      }
      const { data, error } = await supabase
        .from("creators")
        .upsert({ org_id: orgId, name, handle }, { onConflict: "org_id,handle" })
        .select("id")
        .single();
      if (error) throw new Error(`creator upsert failed: ${error.message}`);
      return data;
    },
    async insertAssets(rows) {
      const { data, error } = await supabase
        .from("assets")
        .insert(
          rows.map((r) => ({
            org_id: r.orgId,
            contract_id: r.contractId,
            creator_id: r.creatorId,
            name: r.name,
          })),
        )
        .select("id, name");
      if (error) throw new Error(`asset insert failed: ${error.message}`);
      return data ?? [];
    },
    async insertTerms(rows) {
      const { error } = await supabase.from("rights_terms").insert(rows);
      if (error) throw new Error(`terms insert failed: ${error.message}`);
    },
    async markContractExtracted({ contractId, creatorId }) {
      const { error } = await supabase
        .from("contracts")
        .update({ creator_id: creatorId, extraction_status: "extracted" })
        .eq("id", contractId);
      if (error) throw new Error(`contract update failed: ${error.message}`);
    },
  };
}
