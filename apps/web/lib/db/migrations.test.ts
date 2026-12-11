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
    expect(tables.length).toBeGreaterThanOrEqual(12);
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

  it("creates the three pgmq queues", () => {
    for (const q of ["extract_contract", "hash_asset", "snapshot_audit"]) {
      expect(sql).toContain(`pgmq.create('${q}')`);
    }
  });

  it("asset_hashes is unique per frame and stores a bigint hash", () => {
    const body = tables.find((t) => t.name === "asset_hashes")?.body ?? "";
    expect(body).toMatch(/unique\s*\(asset_id,\s*frame_index\)/i);
    expect(body).toMatch(/hash\s+bigint\s+not null/i);
  });

  for (const fn of ["enqueue_contract_extraction", "enqueue_asset_hash", "enqueue_audit_snapshot"]) {
    it(`${fn} is security definer and checks membership`, () => {
      const m = new RegExp(`create function public\\.${fn}\\([\\s\\S]*?\\n\\$\\$;`, "i").exec(sql);
      expect(m).not.toBeNull();
      expect(m?.[0]).toMatch(/security definer/i);
      expect(m?.[0]).toContain("is_org_member");
    });
  }

  it("match_asset_hashes uses hamming distance on 64 bits", () => {
    expect(sql).toContain("bit_count(");
    expect(sql).toContain("::bit(64)");
  });

  it("database.types.ts lists every table", () => {
    const types = readFileSync(join(here, "database.types.ts"), "utf8");
    for (const { name } of tables) {
      expect(types).toMatch(new RegExp(`\\b${name}: \\{`));
    }
  });
});
