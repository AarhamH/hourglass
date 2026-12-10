import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { jsonSchemaToZod } from "json-schema-to-zod";

const schemaPath = new URL("../schemas/rights-extraction.schema.json", import.meta.url);
const outPath = new URL("../src/generated/rights-extraction.ts", import.meta.url);

export function generateSource(): string {
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  const body = jsonSchemaToZod(schema, { name: "rightsExtractionGenerated", module: "esm", type: false });
  return `// GENERATED FILE, DO NOT EDIT.\n// Source: schemas/rights-extraction.schema.json. Run \`pnpm --filter @hourglass/schema generate\`.\n${body}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(outPath, generateSource());
}
