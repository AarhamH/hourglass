import { AnthropicExtractor } from "./anthropic";
import { FixtureExtractor } from "./fixture";
import type { Extractor } from "./types";

export * from "./types";

export function getExtractor(env: Record<string, string | undefined> = process.env): Extractor {
  const kind = env.EXTRACTOR;
  if (!kind || kind === "fixture") return new FixtureExtractor();
  if (kind === "anthropic") {
    const apiKey = env.ANTHROPIC_API_KEY;
    const model = env.ANTHROPIC_MODEL;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is required when EXTRACTOR=anthropic");
    if (!model) throw new Error("ANTHROPIC_MODEL is required when EXTRACTOR=anthropic");
    return new AnthropicExtractor({ apiKey, model });
  }
  throw new Error(`Unknown EXTRACTOR "${kind}" (expected "fixture" or "anthropic")`);
}
