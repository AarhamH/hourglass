import type { RightsTerm } from "@hourglass/schema";
import type { Database } from "./database.types";

type PublicTables = Database["public"]["Tables"];
export type TableName = keyof PublicTables;
export type Row<T extends TableName> = PublicTables[T]["Row"];
export type Insert<T extends TableName> = PublicTables[T]["Insert"];
export type Update<T extends TableName> = PublicTables[T]["Update"];

// Enumerations mirrored from the CHECK constraints in supabase/migrations. The generated
// types widen them to `string`, so narrow with the guards below when reading rows.

export type UsageType = RightsTerm["usage_type"];
export const USAGE_TYPES = ["organic", "paid", "whitelisting"] as const satisfies readonly UsageType[];

export const EXTRACTION_STATUSES = ["pending", "extracted", "failed"] as const;
export type ExtractionStatus = (typeof EXTRACTION_STATUSES)[number];

export function toExtractionStatus(value: string): ExtractionStatus {
  const match = EXTRACTION_STATUSES.find((s) => s === value);
  if (!match) throw new Error(`Unexpected extraction_status "${value}"`);
  return match;
}
