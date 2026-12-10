import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(
  join(here, "../../../../supabase/migrations/20261210000300_contracts_storage.sql"),
  "utf8",
);

describe("contracts storage migration", () => {
  it("creates a private pdf-only bucket with 20 MB limit", () => {
    expect(sql).toMatch(/'contracts', 'contracts', false, 20971520, array\['application\/pdf'\]/);
  });
  for (const op of ["select", "insert", "delete"]) {
    it(`has ${op} policy using is_org_member on the org folder`, () => {
      const m = sql.match(new RegExp(`create policy \\w+ on storage\\.objects for ${op}[\\s\\S]*?;`));
      expect(m?.[0]).toMatch(/bucket_id = 'contracts'/);
      expect(m?.[0]).toMatch(/public\.is_org_member\(\(\(storage\.foldername\(name\)\)\[1\]\)::uuid\)/);
    });
  }
});
