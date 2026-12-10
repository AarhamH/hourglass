import { type ExtractionStatus, type Row, toExtractionStatus } from "@/lib/db/types";
import { type ReviewStatus, reviewStatus } from "./review-status";

export type ContractListInput = {
  contracts: Pick<Row<"contracts">, "id" | "file_name" | "extraction_status" | "created_at" | "creator_id">[];
  creators: Pick<Row<"creators">, "id" | "name">[];
  terms: Pick<Row<"rights_terms">, "contract_id" | "confirmed_by">[];
};

export type ContractListItem = {
  id: string;
  fileName: string;
  creatorName: string | null;
  createdAt: string;
  extractionStatus: ExtractionStatus;
  termCount: number;
  unconfirmedCount: number;
  review: ReviewStatus;
};

export type TermCounts = { total: number; unconfirmed: number };

export function countTermsByContract(terms: ContractListInput["terms"]): Map<string, TermCounts> {
  const counts = new Map<string, TermCounts>();
  for (const t of terms) {
    const c = counts.get(t.contract_id) ?? { total: 0, unconfirmed: 0 };
    c.total += 1;
    if (t.confirmed_by === null) c.unconfirmed += 1;
    counts.set(t.contract_id, c);
  }
  return counts;
}

/** Joins contracts with creator names and term review progress, preserving contract order. */
export function buildContractList({ contracts, creators, terms }: ContractListInput): ContractListItem[] {
  const creatorName = new Map(creators.map((c) => [c.id, c.name]));
  const counts = countTermsByContract(terms);
  return contracts.map((c) => {
    const { total, unconfirmed } = counts.get(c.id) ?? { total: 0, unconfirmed: 0 };
    const extractionStatus = toExtractionStatus(c.extraction_status);
    return {
      id: c.id,
      fileName: c.file_name,
      // `||` on purpose: a blank name renders as the "–" placeholder, like a missing one.
      creatorName: (c.creator_id && creatorName.get(c.creator_id)) || null,
      createdAt: c.created_at,
      extractionStatus,
      termCount: total,
      unconfirmedCount: unconfirmed,
      review: reviewStatus(extractionStatus, total, unconfirmed),
    };
  });
}
