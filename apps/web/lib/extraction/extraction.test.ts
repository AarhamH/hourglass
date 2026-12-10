import { describe, expect, it } from "vitest";
import { rightsExtractionSchema } from "@hourglass/schema";
import sample from "./fixtures/sample-extraction.json";
import { AnthropicExtractor } from "./anthropic";
import { FixtureExtractor } from "./fixture";
import { getExtractor } from "./index";
import { ExtractionError } from "./types";

const pdf = new Uint8Array([37, 80, 68, 70]);

function fakeFetch(body: unknown, status = 200) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { f, calls };
}

const make = (f: typeof fetch) => new AnthropicExtractor({ apiKey: "k", model: "model-x", fetch: f });
const toolResp = (input: unknown) => ({
  content: [{ type: "tool_use", name: "record_rights_terms", input }],
});

describe("AnthropicExtractor", () => {
  it("sends the expected request and returns typed output", async () => {
    const { f, calls } = fakeFetch(toolResp(sample));
    const out = await make(f).extract({ pdf, fileName: "a.pdf" });
    expect(out.terms).toHaveLength(2);
    expect(calls[0]!.url).toBe("https://api.anthropic.com/v1/messages");
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["x-api-key"]).toBe("k");
    expect(headers["anthropic-version"]).toBe("2023-06-01");
    expect(headers["content-type"]).toBe("application/json");
    const body = JSON.parse(calls[0]!.init.body as string);
    expect(body.model).toBe("model-x");
    expect(body.tool_choice).toEqual({ type: "tool", name: "record_rights_terms" });
    const doc = body.messages[0].content[0];
    expect(doc.type).toBe("document");
    expect(doc.source).toEqual({
      type: "base64",
      media_type: "application/pdf",
      data: Buffer.from(pdf).toString("base64"),
    });
  });

  it("throws invalid_output when source_page is missing", async () => {
    const bad = structuredClone(sample) as { terms: Array<Record<string, unknown>> };
    delete bad.terms[0]!.source_page;
    const { f } = fakeFetch(toolResp(bad));
    await expect(make(f).extract({ pdf, fileName: "a.pdf" })).rejects.toMatchObject({
      code: "invalid_output",
    });
  });

  it("throws http on 500", async () => {
    const { f } = fakeFetch({}, 500);
    const err = await make(f)
      .extract({ pdf, fileName: "a.pdf" })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ExtractionError);
    expect((err as ExtractionError).code).toBe("http");
  });

  it("throws no_tool_output on text-only response", async () => {
    const { f } = fakeFetch({ content: [{ type: "text", text: "hi" }] });
    await expect(make(f).extract({ pdf, fileName: "a.pdf" })).rejects.toMatchObject({
      code: "no_tool_output",
    });
  });
});

describe("FixtureExtractor", () => {
  it("output passes the schema", async () => {
    const out = await new FixtureExtractor().extract();
    expect(rightsExtractionSchema.safeParse(out).success).toBe(true);
  });
});

describe("getExtractor", () => {
  it("defaults to fixture", () => {
    expect(getExtractor({})).toBeInstanceOf(FixtureExtractor);
  });
  it("returns anthropic with env", () => {
    const e = getExtractor({ EXTRACTOR: "anthropic", ANTHROPIC_API_KEY: "k", ANTHROPIC_MODEL: "m" });
    expect(e).toBeInstanceOf(AnthropicExtractor);
  });
  it("throws when model missing", () => {
    expect(() => getExtractor({ EXTRACTOR: "anthropic", ANTHROPIC_API_KEY: "k" })).toThrow(
      /ANTHROPIC_MODEL/,
    );
  });
});
