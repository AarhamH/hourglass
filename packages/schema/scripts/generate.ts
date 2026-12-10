import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type JsonSchema, jsonSchemaToZod } from "json-schema-to-zod";

const schemaPath = new URL("../schemas/rights-extraction.schema.json", import.meta.url);
const outPath = new URL("../src/generated/rights-extraction.ts", import.meta.url);

export function generateSource(): string {
  // Our own checked-in schema file; the tests validate it against fixtures.
  const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as JsonSchema;
  const body = jsonSchemaToZod(schema, { name: "rightsExtractionGenerated", module: "esm", type: false });
  return `// GENERATED FILE, DO NOT EDIT.\n// Source: schemas/rights-extraction.schema.json. Run \`pnpm --filter @hourglass/schema generate\`.\n${body}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(outPath, generateSource());
}
