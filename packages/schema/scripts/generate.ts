import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type JsonSchema, jsonSchemaToZod } from "json-schema-to-zod";

export type SchemaName = "rights-extraction" | "meta-selectors";

const exportNames: Record<SchemaName, string> = {
  "rights-extraction": "rightsExtractionGenerated",
  "meta-selectors": "metaSelectorsGenerated",
};

export function generateSource(name: SchemaName = "rights-extraction"): string {
  // Our own checked-in schema file; the tests validate it against fixtures.
  const schemaPath = new URL(`../schemas/${name}.schema.json`, import.meta.url);
  const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as JsonSchema;
  const body = jsonSchemaToZod(schema, { name: exportNames[name], module: "esm", type: false });
  return `// GENERATED FILE, DO NOT EDIT.\n// Source: schemas/${name}.schema.json. Run \`pnpm --filter @hourglass/schema generate\`.\n${body}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const name of Object.keys(exportNames) as SchemaName[]) {
    writeFileSync(new URL(`../src/generated/${name}.ts`, import.meta.url), generateSource(name));
  }
}
