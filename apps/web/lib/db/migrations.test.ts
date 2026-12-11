import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, "../../../../supabase/migrations");
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(dir, f), "utf8"))
  .join("\n");

const tables = [...sql.matchAll(/create table (?:if not exists )?public\.(\w+)\s*\(([\s\S]*?)\n\);/gi)].map((m) => ({
  name: m[1]!,
  body: m[2]!,
}));

describe("migrations", () => {
  it("finds tables", () => {
    expect(tables.length).toBeGreaterThanOrEqual(11);
  });

  for (const { name, body } of tables) {
    describe(name, () => {
      if (name !== "orgs") {
        it("declares org_id", () => {
          expect(body).toMatch(/\borg_id\s+uuid\s+not null/i);
        });
      }
      it("enables row level security", () => {
        expect(sql).toMatch(new RegExp(`alter table (?:only )?public\\.${name} enable row level security`, "i"));
      });
      it("has at least one policy", () => {
        expect(sql).toMatch(new RegExp(`create policy \\w+ on public\\.${name}\\b`, "i"));
      });
    });
  }

  // This unique constraint is the index behind the extension's batched ad-status lookup.
  it("ads is unique per org and ad_id", () => {
    expect(tables.find((t) => t.name === "ads")?.body).toMatch(/unique\s*\(org_id,\s*ad_id\)/i);
  });

  it("ad_asset_links match_method allows the linking methods", () => {
    const body = tables.find((t) => t.name === "ad_asset_links")?.body ?? "";
    for (const m of ["handle", "ad_id", "creative_id", "manual"]) {
      expect(body).toContain(`'${m}'`);
    }
  });

  it("subscriptions is read-only for members", () => {
    expect(sql).toMatch(/create policy \w+ on public\.subscriptions for select/i);
    expect(sql).not.toMatch(/create policy \w+ on public\.subscriptions for (insert|update|delete|all)/i);
  });

  it("allows expired_running alerts", () => {
    expect(sql).toContain("'expired_running'");
  });

  it("database.types.ts lists every table", () => {
    const types = readFileSync(join(here, "database.types.ts"), "utf8");
    for (const { name } of tables) {
      expect(types).toMatch(new RegExp(`\\b${name}: \\{`));
    }
  });
});
