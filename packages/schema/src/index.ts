import type { z } from "zod";
import rightsExtractionJsonSchemaJson from "../schemas/rights-extraction.schema.json" with { type: "json" };
import { rightsExtractionGenerated } from "./generated/rights-extraction.ts";

export const rightsExtractionSchema = rightsExtractionGenerated;
export type RightsExtraction = z.infer<typeof rightsExtractionSchema>;
export type RightsTerm = RightsExtraction["terms"][number];
export const rightsExtractionJsonSchema: Record<string, unknown> = rightsExtractionJsonSchemaJson;
