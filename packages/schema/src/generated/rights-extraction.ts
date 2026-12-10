// GENERATED FILE, DO NOT EDIT.
// Source: schemas/rights-extraction.schema.json. Run `pnpm --filter @hourglass/schema generate`.
import { z } from "zod"

export const rightsExtractionGenerated = z.object({ "creator": z.object({ "name": z.string().min(1), "handle": z.union([z.string(), z.null()]) }).strict(), "assets": z.array(z.object({ "name": z.string() }).strict()), "terms": z.array(z.object({ "usage_type": z.enum(["organic","paid","whitelisting"]), "channels": z.array(z.string()), "start_date": z.union([z.string().date(), z.null()]), "end_date": z.union([z.string().date(), z.null()]), "exclusivity": z.boolean(), "exclusivity_scope": z.union([z.string(), z.null()]), "fee_basis": z.union([z.string(), z.null()]), "asset_name": z.union([z.string(), z.null()]), "source_quote": z.string().min(1), "source_page": z.number().int().gte(1) }).strict()).min(1) }).strict()

