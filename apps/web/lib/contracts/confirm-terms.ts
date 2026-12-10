import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { rightsExtractionSchema } from "@hourglass/schema";
import type { Database, Json } from "@/lib/db/database.types";

const termShape = rightsExtractionSchema.shape.terms.element.shape;

export const termEditsSchema = z
  .object({
    usage_type: termShape.usage_type,
    channels: termShape.channels,
    start_date: termShape.start_date,
    end_date: termShape.end_date,
    exclusivity: termShape.exclusivity,
    exclusivity_scope: termShape.exclusivity_scope,
    fee_basis: termShape.fee_basis,
    asset_id: z.union([z.string().uuid(), z.null()]),
  })
  .strict()
  .refine((v) => !v.start_date || !v.end_date || v.end_date >= v.start_date, {
    message: "End date must not be before start date",
    path: ["end_date"],
  });

export type TermEdits = z.infer<typeof termEditsSchema>;

export type TermRow = TermEdits & {
  id: string;
  org_id: string;
  contract_id: string;
  source_quote: string;
  source_page: number;
  confirmed_by: string | null;
  confirmed_at: string | null;
};

export type AuditEntry = {
  org_id: string;
  actor_id: string;
  action: "rights_term.confirmed";
  entity_type: "rights_term";
  entity_id: string;
  before: TermRow;
  after: TermRow;
};

export interface ConfirmDb {
  getTerm(orgId: string, termId: string): Promise<TermRow | null>;
  updateTerm(
    orgId: string,
    termId: string,
    patch: TermEdits & { confirmed_by: string; confirmed_at: string },
  ): Promise<void>;
  insertAudit(entry: AuditEntry): Promise<void>;
}

export async function confirmTerm(
  db: ConfirmDb,
  args: { orgId: string; userId: string; termId: string; edits: unknown; now: Date },
): Promise<TermRow> {
  const edits = termEditsSchema.parse(args.edits);
  const before = await db.getTerm(args.orgId, args.termId);
  if (!before) throw new Error("Term not found");
  const confirmedAt = args.now.toISOString();
  await db.updateTerm(args.orgId, args.termId, {
    ...edits,
    confirmed_by: args.userId,
    confirmed_at: confirmedAt,
  });
  const after: TermRow = { ...before, ...edits, confirmed_by: args.userId, confirmed_at: confirmedAt };
  await db.insertAudit({
    org_id: args.orgId,
    actor_id: args.userId,
    action: "rights_term.confirmed",
    entity_type: "rights_term",
    entity_id: args.termId,
    before,
    after,
  });
  return after;
}

const COLUMNS =
  "id, org_id, contract_id, asset_id, usage_type, channels, start_date, end_date, exclusivity, exclusivity_scope, fee_basis, source_quote, source_page, confirmed_by, confirmed_at";

export function supabaseConfirmDb(supabase: SupabaseClient<Database>): ConfirmDb {
  return {
    async getTerm(orgId, termId) {
      const { data, error } = await supabase
        .from("rights_terms")
        .select(COLUMNS)
        .eq("id", termId)
        .eq("org_id", orgId)
        .maybeSingle();
      if (error) throw new Error(`term load failed: ${error.message}`);
      return (data as TermRow | null) ?? null;
    },
    async updateTerm(orgId, termId, patch) {
      const { error } = await supabase
        .from("rights_terms")
        .update(patch)
        .eq("id", termId)
        .eq("org_id", orgId);
      if (error) throw new Error(`term update failed: ${error.message}`);
    },
    async insertAudit(entry) {
      const { error } = await supabase.from("audit_log").insert({
        ...entry,
        before: entry.before as unknown as Json,
        after: entry.after as unknown as Json,
      });
      if (error) throw new Error(`audit insert failed: ${error.message}`);
    },
  };
}
