import type { EnvSource } from "@/lib/env/read";
import { extractorConfig } from "@/lib/env/server";
import { AnthropicExtractor } from "./anthropic";
import { FixtureExtractor } from "./fixture";
import type { Extractor } from "./types";

export * from "./types";
export { enqueueExtraction } from "./queue";

/** `queue` hands extraction to the Go worker; everything else extracts inline in the upload action. */
export function extractionMode(env?: EnvSource): "inline" | "queue" {
  return extractorConfig(env).kind === "queue" ? "queue" : "inline";
}

/** Builds the configured extractor. `env` defaults to `process.env` (see `extractorConfig`). */
export function getExtractor(env?: EnvSource): Extractor {
  const config = extractorConfig(env);
  switch (config.kind) {
    case "fixture":
      return new FixtureExtractor();
    case "anthropic":
      return new AnthropicExtractor({ apiKey: config.apiKey, model: config.model });
    case "queue":
      throw new Error("EXTRACTOR=queue has no in-process extractor; the worker extracts queued contracts");
  }
}
