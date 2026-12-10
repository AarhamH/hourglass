import type { RightsExtraction } from "@hourglass/schema";

export type ExtractInput = { pdf: Uint8Array; fileName: string };

export type Extractor = {
  extract(input: ExtractInput): Promise<RightsExtraction>;
};

export type ExtractionErrorCode = "http" | "no_tool_output" | "invalid_output";

export class ExtractionError extends Error {
  readonly code: ExtractionErrorCode;

  constructor(code: ExtractionErrorCode, message: string) {
    super(message);
    this.name = "ExtractionError";
    this.code = code;
  }
}
