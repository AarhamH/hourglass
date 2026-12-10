import { formCheckbox, formList, formOptionalText, formText } from "@/lib/forms";

/** Field names shared by the term review form and the confirm action. */
export const TERM_FIELDS = {
  termId: "term_id",
  contractId: "contract_id",
  usageType: "usage_type",
  assetId: "asset_id",
  channels: "channels",
  startDate: "start_date",
  endDate: "end_date",
  exclusivity: "exclusivity",
  exclusivityScope: "exclusivity_scope",
  feeBasis: "fee_basis",
} as const;

export type TermFormSubmission = {
  termId: string;
  contractId: string;
  /** Unvalidated; `confirmTerm` parses it with `termEditsSchema`. */
  edits: {
    usage_type: string;
    channels: string[];
    start_date: string | null;
    end_date: string | null;
    exclusivity: boolean;
    exclusivity_scope: string | null;
    fee_basis: string | null;
    asset_id: string | null;
  };
};

export function parseTermForm(form: FormData): TermFormSubmission {
  return {
    termId: formText(form, TERM_FIELDS.termId),
    contractId: formText(form, TERM_FIELDS.contractId),
    edits: {
      usage_type: formText(form, TERM_FIELDS.usageType),
      channels: formList(form, TERM_FIELDS.channels),
      start_date: formOptionalText(form, TERM_FIELDS.startDate),
      end_date: formOptionalText(form, TERM_FIELDS.endDate),
      exclusivity: formCheckbox(form, TERM_FIELDS.exclusivity),
      exclusivity_scope: formOptionalText(form, TERM_FIELDS.exclusivityScope),
      fee_basis: formOptionalText(form, TERM_FIELDS.feeBasis),
      asset_id: formOptionalText(form, TERM_FIELDS.assetId),
    },
  };
}
