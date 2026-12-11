// GENERATED FILE, DO NOT EDIT.
// Source: schemas/jobs/hash-asset.schema.json. Run `pnpm --filter @hourglass/schema generate`.
import { z } from "zod"

export const hashAssetJobGenerated = z.object({ "asset_id": z.string().uuid(), "org_id": z.string().uuid(), "video_path": z.string().min(1) }).strict()

