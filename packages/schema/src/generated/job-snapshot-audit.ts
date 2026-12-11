// GENERATED FILE, DO NOT EDIT.
// Source: schemas/jobs/snapshot-audit.schema.json. Run `pnpm --filter @hourglass/schema generate`.
import { z } from "zod"

export const snapshotAuditJobGenerated = z.object({ "org_id": z.string().uuid(), "requested_by": z.union([z.string().uuid(), z.null()]) }).strict()

