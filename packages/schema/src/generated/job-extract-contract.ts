// GENERATED FILE, DO NOT EDIT.
// Source: schemas/jobs/extract-contract.schema.json. Run `pnpm --filter @hourglass/schema generate`.
import { z } from "zod"

export const extractContractJobGenerated = z.object({ "contract_id": z.string().uuid(), "org_id": z.string().uuid(), "storage_path": z.string().min(1) }).strict()

