// GENERATED FILE, DO NOT EDIT.
// Source: schemas/meta-selectors.schema.json. Run `pnpm --filter @hourglass/schema generate`.
import { z } from "zod"

export const metaSelectorsGenerated = z.object({ "version": z.literal(1), "adLibrary": z.object({ "card": z.string().min(1), "adId": z.object({ "selector": z.string().min(1), "attribute": z.string().min(1).optional(), "pattern": z.string().min(1) }).strict(), "startedRunning": z.object({ "selector": z.string().min(1), "attribute": z.string().min(1).optional(), "pattern": z.string().min(1) }).strict(), "partnership": z.object({ "selector": z.string().min(1), "pattern": z.string().min(1) }).strict() }).strict(), "adsManager": z.object({ "root": z.string().min(1), "row": z.string().min(1), "adId": z.object({ "selector": z.string().min(1), "attribute": z.string().min(1).optional(), "pattern": z.string().min(1) }).strict(), "duplicateTrigger": z.string().min(1) }).strict() }).strict()

