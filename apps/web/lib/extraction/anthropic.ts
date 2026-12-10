import {
  rightsExtractionJsonSchema,
  rightsExtractionSchema,
  type RightsExtraction,
} from "@hourglass/schema";
import { ExtractionError, type Extractor } from "./types";

const TOOL_NAME = "record_rights_terms";

const SYSTEM_PROMPT =
  "You extract creator usage-rights terms from creator-ad contracts. " +
  "Record every distinct usage term you find. For every term, include the verbatim " +
  "source_quote copied exactly from the document and the 1-based source_page where it appears. " +
  "Use null for values the document does not state; never guess.";

export interface AnthropicExtractorOptions {
  apiKey: string;
  model: string;
  fetch?: typeof fetch;
  baseUrl?: string;
}

export class AnthropicExtractor implements Extractor {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;

  constructor(opts: AnthropicExtractorOptions) {
    this.apiKey = opts.apiKey;
    this.model = opts.model;
    this.fetchImpl = opts.fetch ?? ((...args) => fetch(...args));
    this.baseUrl = opts.baseUrl ?? "https://api.anthropic.com";
  }

  async extract(input: { pdf: Uint8Array; fileName: string }): Promise<RightsExtraction> {
    const res = await this.fetchImpl(`${this.baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "document",
                source: {
                  type: "base64",
                  media_type: "application/pdf",
                  data: Buffer.from(input.pdf).toString("base64"),
                },
              },
              {
                type: "text",
                text: `Extract the usage-rights terms from this contract (${input.fileName}) using the ${TOOL_NAME} tool.`,
              },
            ],
          },
        ],
        tools: [
          {
            name: TOOL_NAME,
            description: "Record the extracted usage-rights terms.",
            input_schema: rightsExtractionJsonSchema,
          },
        ],
        tool_choice: { type: "tool", name: TOOL_NAME },
      }),
    });

    if (!res.ok) {
      throw new ExtractionError("http", `Anthropic API request failed with status ${res.status}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; name?: string; input?: unknown }>;
    };
    const block = data.content?.find((b) => b.type === "tool_use" && b.name === TOOL_NAME);
    if (!block) {
      throw new ExtractionError("no_tool_output", "Model response contained no tool output");
    }

    const parsed = rightsExtractionSchema.safeParse(block.input);
    if (!parsed.success) {
      throw new ExtractionError(
        "invalid_output",
        `Model output failed validation: ${parsed.error.message}`,
      );
    }
    return parsed.data;
  }
}
