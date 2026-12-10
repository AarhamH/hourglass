import { rightsExtractionSchema, type RightsExtraction } from "@hourglass/schema";
import sample from "./fixtures/sample-extraction.json" with { type: "json" };
import type { Extractor } from "./types";

export class FixtureExtractor implements Extractor {
  extract(): Promise<RightsExtraction> {
    return Promise.resolve(rightsExtractionSchema.parse(sample));
  }
}
