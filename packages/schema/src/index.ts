import type { z } from "zod";
import rightsExtractionJsonSchemaJson from "../schemas/rights-extraction.schema.json" with { type: "json" };
import defaultMetaSelectorsJson from "../selectors/meta-selectors.default.json" with { type: "json" };
import { extractContractJobGenerated } from "./generated/job-extract-contract.ts";
import { hashAssetJobGenerated } from "./generated/job-hash-asset.ts";
import { snapshotAuditJobGenerated } from "./generated/job-snapshot-audit.ts";
import { metaSelectorsGenerated } from "./generated/meta-selectors.ts";
import { rightsExtractionGenerated } from "./generated/rights-extraction.ts";

export const rightsExtractionSchema = rightsExtractionGenerated;
export type RightsExtraction = z.infer<typeof rightsExtractionSchema>;
export type RightsTerm = RightsExtraction["terms"][number];
export const rightsExtractionJsonSchema: Record<string, unknown> = rightsExtractionJsonSchemaJson;

export const metaSelectorsSchema = metaSelectorsGenerated;
export type MetaSelectors = z.infer<typeof metaSelectorsSchema>;
export const defaultMetaSelectors: MetaSelectors = metaSelectorsSchema.parse(defaultMetaSelectorsJson);

export const extractContractJob = extractContractJobGenerated;
export type ExtractContractJob = z.infer<typeof extractContractJob>;
export const hashAssetJob = hashAssetJobGenerated;
export type HashAssetJob = z.infer<typeof hashAssetJob>;
export const snapshotAuditJob = snapshotAuditJobGenerated;
export type SnapshotAuditJob = z.infer<typeof snapshotAuditJob>;
