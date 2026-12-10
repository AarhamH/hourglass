# Phase 1 tasks

<!-- Written by hg-planner. Keep each task block self-contained: the developer reads ONLY its own block. -->

Summary: Build the rights ledger. A brand signs in with a magic link, uploads a creator contract PDF, gets rights terms extracted (each with a source quote and page), confirms them, sees expiry status per asset on a dashboard, and receives deduplicated email alerts at 30/14/3 days before expiry and on expiry. No ads, extension, Slack, Stripe or Go worker.

## Waves
- Wave 1: T01
- Wave 2: T02, T03, T04
- Wave 3: T05, T06
- Wave 4: T07, T09
- Wave 5: T08, T10
<!-- Tasks in the same wave must have no dependencies on each other and touch disjoint files. Max 3 tasks per wave. -->

Shared-file ownership (to keep waves conflict-free):
- `pnpm-lock.yaml` changes only in T01 (W1), T04 (W2), T05 (W3), T09 (W4), T10 (W5).
- `.env.example` is written once, in T01, with every phase-1 variable. Later tasks must not edit it.
- `apps/web/components/ui/*` (shadcn) is created in T01. Later tasks only import from it.
- Migration files use fixed names given in each task, so they never collide.

---

### T01: Scaffold monorepo with Next.js, shared packages and CI
- **Branch:** `mvp/p1-t01-scaffold-ci`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L387–411 (stack, repo layout), L425–436 (web stack), L506–514 (testing/CI)
- **Files:**
  - `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.npmrc` (optional), `.gitignore`, `.env.example`
  - `.github/workflows/ci.yml`
  - `apps/web/**` (Next.js app, `components.json`, `components/ui/*`, `lib/utils.ts`, `vitest.config.ts`, one smoke test)
  - `packages/core/**`, `packages/schema/**` (skeletons)
- **Do:**
  - Root `package.json`: `"private": true`, `"packageManager": "pnpm@10.34.9"`, `"engines": { "node": ">=22" }`, scripts `lint`, `typecheck`, `test`, `build` that call `turbo run <task>`. devDependencies: `turbo`, `typescript`, `eslint`, `typescript-eslint`, `vitest`.
  - `pnpm-workspace.yaml` with `packages: ["apps/*", "packages/*"]`.
  - `turbo.json` tasks: `build` (dependsOn `^build`, outputs `.next/**`, `!.next/cache/**`, `dist/**`), `lint`, `typecheck`, `test` (no outputs, not cached on env changes).
  - `tsconfig.base.json`: `strict: true`, `noUncheckedIndexedAccess: true`, `moduleResolution: "bundler"`, `module: "esnext"`, `target: "es2022"`, `skipLibCheck: true`.
  - `packages/core` and `packages/schema`: source-only internal packages. `package.json` name `@hourglass/core` / `@hourglass/schema`, `"type": "module"`, `"exports": { ".": "./src/index.ts" }`, scripts `lint` (eslint), `typecheck` (`tsc --noEmit`), `test` (`vitest run`). No `build` script. `tsconfig.json` extends base with `allowImportingTsExtensions: true` and `noEmit: true`. **Relative imports inside these packages use explicit `.ts` extensions** (so the Deno edge function can import them later). Each has `src/index.ts` exporting a placeholder constant and one passing Vitest test.
  - `apps/web`: Next.js (latest stable, App Router, TypeScript, `src`-less layout: `app/`, `components/`, `lib/`), Tailwind CSS, shadcn/ui initialised (`components.json`). Add shadcn components: `button`, `input`, `label`, `card`, `badge`, `table`, `select`, `textarea`, `checkbox`, `alert`, `dropdown-menu`. Dependencies include `@hourglass/core` and `@hourglass/schema` as `workspace:*`; `next.config.ts` sets `transpilePackages: ["@hourglass/core", "@hourglass/schema"]`. Scripts: `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `build` (`next build`). Vitest config with `environment: "node"` default, includes `**/*.test.ts?(x)`, excludes `.next`, and resolves the `@/` alias. Add one smoke test (e.g. `lib/utils.test.ts` testing `cn`).
  - Home page `app/page.tsx`: simple "Hourglass" landing with a link to `/login` (page is added later; a 404 is fine for now).
  - `eslint.config.mjs` at root: flat config with `typescript-eslint` recommended, Next.js rules for `apps/web`, ignores `.next`, `node_modules`, `**/generated/**`, `apps/web/components/ui/**`.
  - `.github/workflows/ci.yml`: on `push` to `main` and `pull_request`. Steps: checkout, `pnpm/action-setup@v4` (version from `packageManager`), `actions/setup-node@v4` with Node 22 and `cache: pnpm`, `pnpm install --frozen-lockfile`, `pnpm turbo run lint typecheck test build`. No secrets used.
  - `.env.example` with placeholder values for every phase-1 variable: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key`, `SUPABASE_SERVICE_ROLE_KEY=your-service-role-key`, `NEXT_PUBLIC_APP_URL=http://localhost:3000`, `EXTRACTOR=fixture`, `ANTHROPIC_API_KEY=your-anthropic-key`, `ANTHROPIC_MODEL=your-model-id`, `RESEND_API_KEY=your-resend-key`, `ALERTS_FROM_EMAIL=alerts@example.com`. One comment line per group.
  - `.gitignore`: append Node entries (`node_modules/`, `.next/`, `.turbo/`, `dist/`, `coverage/`, `.env*.local`, `*.tsbuildinfo`, `.vercel/`, `supabase/.temp/`, `supabase/.branches/`) and add `!.env.example` after the existing `.env` rule. Keep the existing Go entries.
- **Acceptance criteria:**
  - [ ] `pnpm install --frozen-lockfile` succeeds with pnpm 10.34.9.
  - [ ] `pnpm turbo run lint typecheck test build` passes locally with zero errors.
  - [ ] CI workflow runs the same command and contains no secrets.
  - [ ] `apps/web` imports a placeholder export from `@hourglass/core` (e.g. on the home page) and builds.
  - [ ] Each of `apps/web`, `packages/core`, `packages/schema` has at least one passing Vitest test.
  - [ ] `.env.example` lists all variables above with placeholder values only; `.env` stays ignored.
  - [ ] Hand-written changes stay under ~400 lines (lockfile and shadcn-generated `components/ui/*` excluded).
- **Test commands:**
  - `pnpm install --frozen-lockfile 2>&1 | tail -n 20`
  - `pnpm turbo run lint typecheck test 2>&1 | tail -n 40`
  - `pnpm turbo run build 2>&1 | tail -n 40`

---

### T02: Add Supabase schema migrations with RLS and generated DB types
- **Branch:** `mvp/p1-t02-db-schema`
- **Depends on:** T01
- **Plan refs:** Hourglass-Plan.md L458–461 (main tables), L374–376 (sensitive contracts, RLS), L413–423 (types generated from migrations), L429 (supabase-js as logged-in user)
- **Files:**
  - `supabase/config.toml` (from `supabase init`), `supabase/seed.sql` (empty or comment only)
  - `supabase/migrations/20261210000100_core_tables.sql`
  - `apps/web/lib/db/database.types.ts`
  - `apps/web/lib/db/migrations.test.ts`
- **Do:**
  - Create tables (all with `id uuid primary key default gen_random_uuid()`, `created_at timestamptz not null default now()`):
    - `orgs` (`name text not null`). This table's `id` is its org id; it has no separate `org_id` column.
    - `members` (`org_id` → orgs, `user_id uuid not null` → `auth.users`, `email text not null`, `role text not null default 'owner' check (role in ('owner','member'))`, unique `(org_id, user_id)`).
    - `creators` (`org_id`, `name text not null`, `handle text`, unique `(org_id, handle)`).
    - `contracts` (`org_id`, `creator_id` → creators nullable, `file_name text not null`, `storage_path text not null`, `extraction_status text not null default 'pending' check (in ('pending','extracted','failed'))`, `uploaded_by uuid` → auth.users).
    - `assets` (`org_id`, `contract_id` → contracts on delete cascade, `creator_id` → creators, `name text not null`).
    - `rights_terms` (`org_id`, `contract_id` → contracts on delete cascade, `asset_id` → assets nullable (null = applies to all assets on the contract), `usage_type text not null check (in ('organic','paid','whitelisting'))`, `channels text[] not null default '{}'`, `start_date date`, `end_date date`, `exclusivity boolean not null default false`, `exclusivity_scope text`, `fee_basis text`, `source_quote text not null`, `source_page int not null check (source_page >= 1)`, `confirmed_by uuid` → auth.users, `confirmed_at timestamptz`).
    - `alerts` (`org_id`, `rights_term_id` → rights_terms on delete cascade, `kind text not null check (kind in ('d30','d14','d3','expired'))`, `sent_at timestamptz`, unique `(rights_term_id, kind)`).
    - `audit_log` (`org_id`, `actor_id uuid`, `action text not null`, `entity_type text not null`, `entity_id uuid`, `before jsonb`, `after jsonb`).
  - Every table except `orgs` has `org_id uuid not null references orgs(id) on delete cascade` and an index on `org_id`.
  - Helper: `create function public.is_org_member(p_org uuid) returns boolean language sql stable security definer set search_path = public` checking `members` for `auth.uid()`.
  - `alter table ... enable row level security` on every table. Policies: `orgs` select where `is_org_member(id)`; every other table select/insert/update/delete where `is_org_member(org_id)`; `audit_log` select + insert only (no update/delete); `alerts` select only for users (writes come from the service role).
  - Generate `apps/web/lib/db/database.types.ts` with `supabase gen types typescript --local > apps/web/lib/db/database.types.ts` after `supabase db reset`. If Docker is not available, hand-write the file in exactly the shape `supabase gen types` produces (`Database` type with `public.Tables.<name>.Row/Insert/Update`) and add a header comment with the regeneration command.
  - `migrations.test.ts` (Vitest, node): read every `supabase/migrations/*.sql`, find each `create table` in `public`, and assert (a) it declares `org_id` (except `orgs`), (b) a matching `enable row level security` exists, (c) at least one `create policy ... on <table>` exists. Also assert `database.types.ts` lists every table name found.
- **Acceptance criteria:**
  - [ ] All 8 tables exist with the columns above; `rights_terms` has `source_quote`, `source_page`, `confirmed_by`, `confirmed_at`.
  - [ ] Every table has RLS enabled and policies scoped through `is_org_member`.
  - [ ] `alerts` has a unique constraint on `(rights_term_id, kind)`.
  - [ ] `migrations.test.ts` passes and fails if a table without `org_id` or RLS is added (verify by temporarily editing, then revert).
  - [ ] If the Supabase CLI and Docker are available, `supabase db reset` applies cleanly.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=web 2>&1 | tail -n 40`
  - (optional, needs Docker) `supabase db reset 2>&1 | tail -n 20`

---

### T03: Implement rights status and alert-threshold logic in core
- **Branch:** `mvp/p1-t03-core-status`
- **Depends on:** T01
- **Plan refs:** Hourglass-Plan.md L86–90 (status colours), L99 (alerts at 30/14/3 days and expired)
- **Files:** `packages/core/src/index.ts`, `packages/core/src/dates.ts`, `packages/core/src/status.ts`, `packages/core/src/alerts.ts`, `packages/core/src/*.test.ts`
- **Do:**
  - No new dependencies. Pure functions only. Relative imports use explicit `.ts` extensions (e.g. `import { daysUntil } from "./dates.ts"`). No Node or DOM APIs, so the module also runs in Deno.
  - Dates are ISO `YYYY-MM-DD` strings compared in UTC. `dates.ts`: `parseIsoDate(s)` (throws on invalid), `daysUntil(endDate, today)` returning whole days (`end - today`).
  - `status.ts`: `export type RightsStatus = "ok" | "expiring" | "expired" | "unknown"`; `EXPIRING_WINDOW_DAYS = 14`; `getRightsStatus({ endDate, today })`: `unknown` if `endDate` is null; `expired` if `daysUntil < 0` (the end date itself is still valid); `expiring` if `0 <= days <= 14`; else `ok`. Export `STATUS_LABEL` mapping (`ok` → "OK", `expiring` → "Expiring", `expired` → "Expired", `unknown` → "No end date").
  - `alerts.ts`: `export type AlertKind = "d30" | "d14" | "d3" | "expired"`; `ALERT_THRESHOLDS = [30, 14, 3] as const`; `dueAlert({ endDate, today, alreadySent: AlertKind[] }): AlertKind | null` returns the most urgent crossed kind not yet sent (`expired` if days < 0, else smallest threshold `t` with `days <= t`), or null. If a more urgent kind was already sent, return null (never send a less urgent alert after a more urgent one). `planAlerts(terms: { id, endDate, confirmed: boolean }[], sent: Record<id, AlertKind[]>, today)` returns `{ termId, kind }[]` for confirmed terms with a due alert; unconfirmed terms never alert.
  - Re-export everything from `src/index.ts` and remove the T01 placeholder (update the placeholder import in `apps/web` only if it would break; prefer keeping the placeholder export if `apps/web` uses it).
- **Acceptance criteria:**
  - [ ] Boundary tests: end date = today → `expiring`; today + 14 → `expiring`; today + 15 → `ok`; today − 1 → `expired`; null → `unknown`.
  - [ ] `dueAlert` tests: 31 days → null; 30 → `d30`; 29 with `d30` sent → null; 14 → `d14`; 3 → `d3`; −1 → `expired`; −1 with `expired` sent → null; 10 days with nothing sent → `d14` only; month and year boundaries and a leap day.
  - [ ] `planAlerts` skips unconfirmed terms and terms with no end date.
  - [ ] 100% line coverage of `status.ts` and `alerts.ts` (`vitest run --coverage` if coverage is configured; otherwise tests for every branch).
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/core 2>&1 | tail -n 40`

---

### T04: Add rights-terms JSON Schema with generated Zod validators
- **Branch:** `mvp/p1-t04-schema-zod`
- **Depends on:** T01
- **Plan refs:** Hourglass-Plan.md L94 (fields extracted), L413–423 (JSON Schema → Zod), L370 (quote and clause for every term)
- **Files:** `packages/schema/package.json`, `pnpm-lock.yaml`, `packages/schema/schemas/rights-extraction.schema.json`, `packages/schema/scripts/generate.ts` (or `.mjs`), `packages/schema/src/generated/rights-extraction.ts`, `packages/schema/src/index.ts`, `packages/schema/src/*.test.ts`, `packages/schema/src/fixtures/*.json`
- **Do:**
  - Add `zod` (dependency) and `json-schema-to-zod` + `tsx` (devDependencies) to `packages/schema`.
  - `rights-extraction.schema.json` (draft 2020-12, `additionalProperties: false` throughout):
    - `creator`: `{ name: string (minLength 1), handle: string | null }`
    - `assets`: array of `{ name: string }`
    - `terms`: array (minItems 1) of `{ usage_type: enum organic|paid|whitelisting, channels: string[], start_date: string (format date) | null, end_date: string (format date) | null, exclusivity: boolean, exclusivity_scope: string | null, fee_basis: string | null, asset_name: string | null, source_quote: string (minLength 1), source_page: integer (minimum 1) }`
    - All properties required (nullable where shown) so the same schema works as an LLM tool input schema.
  - `scripts/generate.ts`: reads the JSON Schema, runs `json-schema-to-zod`, writes `src/generated/rights-extraction.ts` with a "generated, do not edit" header. Add `"generate": "tsx scripts/generate.ts"` script. Commit the generated file.
  - `src/index.ts` exports: the Zod schema as `rightsExtractionSchema`, the inferred type `RightsExtraction`, `RightsTerm` (element type of `terms`), and the raw JSON Schema object as `rightsExtractionJsonSchema` (imported via JSON import or re-exported const). Use explicit `.ts` extensions in relative imports.
  - Add an ISO-date refinement so `start_date`/`end_date` must be valid `YYYY-MM-DD` dates (in hand-written `index.ts` wrapping the generated schema if the generator doesn't enforce `format`).
  - Fixtures: `valid-extraction.json` (one creator, two assets, two terms) and a few invalid cases.
- **Acceptance criteria:**
  - [ ] `pnpm --filter @hourglass/schema generate` regenerates the file with no git diff.
  - [ ] A test regenerates in memory and asserts it equals the committed file (guards drift).
  - [ ] Tests: the valid fixture parses; missing `source_quote`, `source_page: 0`, an unknown `usage_type`, an extra property, and `end_date: "2026-02-30"` are each rejected.
  - [ ] `rightsExtractionJsonSchema` is exported and is a plain JSON object.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm --filter @hourglass/schema generate && git diff --exit-code packages/schema/src/generated`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/schema 2>&1 | tail -n 40`

---

### T05: Add magic-link auth with automatic org creation
- **Branch:** `mvp/p1-t05-auth-org`
- **Depends on:** T02
- **Plan refs:** Hourglass-Plan.md L429 (supabase-js as logged-in user, RLS), L458–461 (orgs, members)
- **Files:**
  - `apps/web/package.json`, `pnpm-lock.yaml`
  - `apps/web/lib/supabase/server.ts`, `apps/web/lib/supabase/client.ts`, `apps/web/lib/supabase/middleware.ts`, `apps/web/lib/auth/*.ts` (+ tests)
  - `apps/web/middleware.ts`
  - `apps/web/app/login/page.tsx`, `apps/web/app/login/actions.ts`, `apps/web/app/auth/callback/route.ts`, `apps/web/app/auth/signout/route.ts`
  - `apps/web/app/(app)/layout.tsx`, `apps/web/app/(app)/dashboard/page.tsx` (stub)
  - `supabase/migrations/20261210000200_new_user_org.sql`
- **Do:**
  - Add `@supabase/supabase-js` and `@supabase/ssr` to `apps/web`.
  - `lib/supabase/server.ts`: `createServerClient<Database>` using cookies from `next/headers`, typed with `Database` from `@/lib/db/database.types`. `client.ts`: browser client. `middleware.ts` (lib): refreshes the session and returns the user.
  - `apps/web/middleware.ts`: protect everything under the `(app)` routes (`/dashboard`, `/contracts`); unauthenticated users are redirected to `/login?next=<path>`. Exclude static assets, `/login`, `/auth/*`, `/`.
  - Login page: email input, server action calling `signInWithOtp({ email, options: { emailRedirectTo: \`${NEXT_PUBLIC_APP_URL}/auth/callback?next=...\` } })`, validated with Zod; shows "Check your email". Only allow relative `next` paths (reject open redirects) via a pure `safeNextPath()` helper in `lib/auth/`.
  - `auth/callback/route.ts`: `exchangeCodeForSession(code)`, then redirect to `safeNextPath(next) ?? "/dashboard"`; on error redirect to `/login?error=1`.
  - `auth/signout/route.ts`: POST signs out and redirects to `/login`.
  - Migration `20261210000200_new_user_org.sql`: `security definer` trigger function on `auth.users` insert that creates an `orgs` row (name derived from the email local part, e.g. `"alice's org"`) and a `members` row (`role 'owner'`, `email` from the user). `set search_path = public`.
  - `lib/auth/current-org.ts`: `getCurrentOrg(supabase)` returns `{ userId, orgId, email }` from `members` for the signed-in user (first membership), or throws/redirects if none.
  - `(app)/layout.tsx`: header with nav links "Dashboard" (`/dashboard`) and "Contracts" (`/contracts`), the user's email, and a sign-out button. `(app)/dashboard/page.tsx`: stub showing "Dashboard" and the org name (replaced in a later task).
- **Acceptance criteria:**
  - [ ] Visiting `/dashboard` while signed out redirects to `/login?next=%2Fdashboard`.
  - [ ] `safeNextPath` tests: accepts `/contracts`, rejects `//evil.com`, `https://evil.com`, `/\\evil`, empty.
  - [ ] Callback route test (mocked Supabase client): success redirects to `next`; error redirects to `/login?error=1`.
  - [ ] Login action test (mocked client): invalid email returns a validation error and does not call `signInWithOtp`.
  - [ ] Trigger migration creates exactly one org and one owner membership per new user (verify with `supabase db reset` and a SQL insert if Docker is available); T02's migration test still passes.
  - [ ] No real Supabase calls in tests; build passes with only `.env.example` placeholder values.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=web 2>&1 | tail -n 40`

---

### T06: Add Extractor interface with Anthropic and fixture implementations
- **Branch:** `mvp/p1-t06-extractor`
- **Depends on:** T04
- **Plan refs:** Hourglass-Plan.md L94 (fields extracted, a person confirms), L370 (show which clause each term came from), L512 (accuracy test set)
- **Files:** `apps/web/lib/extraction/types.ts`, `apps/web/lib/extraction/anthropic.ts`, `apps/web/lib/extraction/fixture.ts`, `apps/web/lib/extraction/index.ts`, `apps/web/lib/extraction/fixtures/sample-extraction.json`, `apps/web/lib/extraction/*.test.ts`
- **Do:**
  - **No new dependencies** (do not edit `package.json`). Call the Anthropic Messages API with `fetch`, injected for tests.
  - `types.ts`: `interface Extractor { extract(input: { pdf: Uint8Array; fileName: string }): Promise<RightsExtraction> }` (type from `@hourglass/schema`), and `class ExtractionError extends Error` with a `code` (`"http" | "no_tool_output" | "invalid_output"`).
  - `anthropic.ts`: `class AnthropicExtractor implements Extractor`, constructor `{ apiKey, model, fetch?: typeof fetch, baseUrl? }`. POST `${baseUrl ?? "https://api.anthropic.com"}/v1/messages` with headers `x-api-key`, `anthropic-version: 2023-06-01`, `content-type: application/json`. Body: `model`, `max_tokens: 4096`, a system prompt instructing it to extract creator usage-rights terms and give for every term the verbatim `source_quote` and 1-based `source_page`; one user message with a `document` content block (`source: { type: "base64", media_type: "application/pdf", data }`) plus a short text instruction; `tools: [{ name: "record_rights_terms", input_schema: rightsExtractionJsonSchema }]`; `tool_choice: { type: "tool", name: "record_rights_terms" }`. Parse the `tool_use` block input with `rightsExtractionSchema`; throw `ExtractionError` on non-2xx, missing tool output or Zod failure. Never log the PDF or API key.
  - `fixture.ts`: `class FixtureExtractor implements Extractor` returning the parsed `sample-extraction.json` (validated by the Zod schema) regardless of input.
  - `index.ts`: `getExtractor(env = process.env): Extractor` returns `FixtureExtractor` when `EXTRACTOR` is unset or `fixture`; `AnthropicExtractor` when `anthropic`, requiring `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` (throw a clear error if missing). The model id comes only from env; no hard-coded model ids.
- **Acceptance criteria:**
  - [ ] Tests use a fake `fetch`; no network calls. Assert the request URL, headers, `model` from env, a `document` block with base64 data, and forced `tool_choice`.
  - [ ] A valid tool response returns a typed `RightsExtraction`; a response missing `source_page` throws `ExtractionError` with `code: "invalid_output"`; HTTP 500 throws `code: "http"`; a text-only response throws `code: "no_tool_output"`.
  - [ ] `getExtractor` tests cover fixture default, anthropic with env, and anthropic with missing model.
  - [ ] `FixtureExtractor` output passes `rightsExtractionSchema`.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=web 2>&1 | tail -n 40`

---

### T07: Add contract upload to private storage with draft term extraction
- **Branch:** `mvp/p1-t07-contract-upload`
- **Depends on:** T05, T06
- **Plan refs:** Hourglass-Plan.md L94 (upload PDFs, extract terms), L374–376 (private storage, RLS, minimum data)
- **Files:**
  - `supabase/migrations/20261210000300_contracts_storage.sql`
  - `apps/web/app/(app)/contracts/page.tsx`, `apps/web/app/(app)/contracts/new/page.tsx`, `apps/web/app/(app)/contracts/actions.ts`
  - `apps/web/components/contracts/upload-form.tsx`
  - `apps/web/lib/contracts/validate-upload.ts`, `apps/web/lib/contracts/persist-extraction.ts`, `apps/web/lib/contracts/*.test.ts`
- **Do:**
  - **No new dependencies.**
  - Migration: insert a private bucket `contracts` (`public = false`, `file_size_limit` 20 MB, `allowed_mime_types` `{application/pdf}`) into `storage.buckets`, and `storage.objects` policies for select/insert/delete where `bucket_id = 'contracts'` and `public.is_org_member(((storage.foldername(name))[1])::uuid)`.
  - `validate-upload.ts`: pure `validateContractFile({ name, type, size, firstBytes })` that requires `application/pdf`, size between 1 byte and 20 MB, and the `%PDF-` magic bytes. Returns a typed result, not exceptions.
  - `actions.ts` server action `uploadContract(formData)`: get user/org via `getCurrentOrg`; validate; generate `contractId`; upload to `contracts/${orgId}/${contractId}.pdf`; insert `contracts` row (`extraction_status 'pending'`, `uploaded_by`); call `getExtractor().extract(...)`; call `persistExtraction`; on extractor error set `extraction_status 'failed'` and keep the file. Redirect to `/contracts/${contractId}/review` on success, or back to `/contracts` with an error message on failure.
  - `persist-extraction.ts`: `persistExtraction(db, { orgId, contractId, extraction })` where `db` is a narrow interface (not the raw Supabase client) so it can be faked. Upserts the creator by `(org_id, handle)` (insert by name when handle is null), inserts assets, inserts `rights_terms` mapped from the extraction with `asset_id` resolved from `asset_name` (null if no match), `confirmed_by`/`confirmed_at` null, then sets the contract's `creator_id` and `extraction_status 'extracted'`. Provide a Supabase-backed implementation of the interface in the same file.
  - `contracts/page.tsx`: list the org's contracts (file name, creator, status, uploaded date) with a link to review and an "Upload contract" button. `new/page.tsx` renders `upload-form.tsx` (file input accepting `.pdf`, submit button with pending state).
- **Acceptance criteria:**
  - [ ] `validateContractFile` tests: accepts a PDF; rejects wrong MIME, wrong magic bytes, empty file and >20 MB.
  - [ ] `persistExtraction` tests with an in-memory fake: creates creator, assets and terms; maps `asset_name` to `asset_id`; all terms unconfirmed; contract marked `extracted`.
  - [ ] Storage path always starts with the user's `orgId`; bucket is private and policies use `is_org_member`.
  - [ ] Tests never hit Supabase or Anthropic (`FixtureExtractor` or fakes only).
  - [ ] T02's migration test still passes.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=web 2>&1 | tail -n 40`

---

### T08: Build the term confirmation screen with source quotes and audit log
- **Branch:** `mvp/p1-t08-confirm-terms`
- **Depends on:** T07
- **Plan refs:** Hourglass-Plan.md L94 (a person confirms every extraction), L370 (not legal advice, show the source clause)
- **Files:** `apps/web/app/(app)/contracts/[id]/review/page.tsx`, `apps/web/app/(app)/contracts/[id]/review/actions.ts`, `apps/web/components/contracts/term-review-form.tsx`, `apps/web/components/legal-notice.tsx`, `apps/web/lib/contracts/confirm-terms.ts`, `apps/web/lib/contracts/confirm-terms.test.ts`
- **Do:**
  - **No new dependencies.**
  - Review page (server component): loads the contract, creator, assets and its `rights_terms` for the current org (RLS applies). For each term, show the editable fields (usage type select, channels as comma-separated input, start/end date inputs, exclusivity checkbox + scope, fee basis, asset select) **side by side with** the `source_quote` (blockquote) and "Page N". Confirmed terms show "Confirmed by <email> on <date>".
  - `legal-notice.tsx`: an `Alert` reading "Not legal advice. Check every term against the signed contract." rendered at the top of the review page.
  - `confirm-terms.ts`: `confirmTerm(db, { orgId, userId, termId, edits, now })`. Validates `edits` with a Zod schema (reuse field rules from `@hourglass/schema`, end date not before start date), loads the current row, updates the fields plus `confirmed_by = userId`, `confirmed_at = now`, and inserts an `audit_log` row `{ action: "rights_term.confirmed", entity_type: "rights_term", entity_id, actor_id, before, after }`. `db` is a narrow, fakeable interface with a Supabase implementation.
  - `actions.ts`: server action per term calling `confirmTerm`, then `revalidatePath`. A "Confirm all unchanged" button confirms the remaining unconfirmed terms one by one.
- **Acceptance criteria:**
  - [ ] Each term shows its source quote and page next to its editable fields; the "Not legal advice" notice is visible.
  - [ ] `confirmTerm` tests (fake db): sets `confirmed_by`/`confirmed_at`; writes one audit row with correct `before` and `after`; rejects end < start and unknown usage types without writing anything; editing a term then confirming stores the edited values.
  - [ ] No term is shown as confirmed unless `confirmed_by` is set.
  - [ ] Build passes.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=web 2>&1 | tail -n 40`

---

### T09: Build the expiry dashboard with TanStack Table and status badges
- **Branch:** `mvp/p1-t09-expiry-dashboard`
- **Depends on:** T03, T05
- **Plan refs:** Hourglass-Plan.md L86–90 (status colours), L428 (Tailwind + shadcn/ui + TanStack Table)
- **Files:** `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/app/(app)/dashboard/page.tsx` (replaces the stub), `apps/web/components/dashboard/rights-table.tsx`, `apps/web/components/dashboard/status-badge.tsx`, `apps/web/lib/dashboard/rows.ts`, `apps/web/lib/dashboard/rows.test.ts`, `apps/web/components/dashboard/*.test.tsx` (optional)
- **Do:**
  - Add `@tanstack/react-table` to `apps/web`.
  - `rows.ts`: pure `buildDashboardRows({ assets, terms, creators, contracts, today })` that produces one row per (asset, applicable term) — a term with `asset_id` null applies to every asset on its contract; assets with no terms produce one row with status `unknown`. Each row: asset name, creator name/handle, usage type, channels, start, end, days left, `status` (from `getRightsStatus` in `@hourglass/core`), `confirmed` flag, contract id. Unconfirmed terms get status shown as "Unconfirmed" and sort after confirmed ones.
  - `status-badge.tsx`: shadcn `Badge` with green/amber/red/grey styling for ok/expiring/expired/unknown plus a text label (never colour only). Show "Unconfirmed" in an outline badge.
  - `rights-table.tsx` (client component): TanStack Table with sortable columns (asset, creator, usage, end date, days left, status), default sort by days left ascending, a text filter (asset/creator) and a status filter (`select`: all/ok/expiring/expired/unconfirmed). Row links to `/contracts/<id>/review`. Empty state links to `/contracts/new`.
  - `dashboard/page.tsx`: server component loading the org's assets, terms, creators and contracts via the server Supabase client, computing rows with today's UTC date, rendering summary counts (expired / expiring / ok) and the table.
- **Acceptance criteria:**
  - [ ] `buildDashboardRows` tests: null `asset_id` term fans out to all contract assets; asset without terms → `unknown`; statuses match `@hourglass/core` at boundaries (0, 14, 15, −1 days); unconfirmed flag carried through.
  - [ ] Table supports sorting by end date and filtering by status and text (a component test with Testing Library is welcome but optional; at minimum test the filter/sort helper functions).
  - [ ] Status badges include a text label.
  - [ ] Build passes.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=web 2>&1 | tail -n 40`

---

### T10: Send expiry email alerts from a scheduled Supabase Edge Function
- **Branch:** `mvp/p1-t10-expiry-alerts`
- **Depends on:** T03, T02
- **Plan refs:** Hourglass-Plan.md L99 (alerts at 30/14/3 days and expired), L430 (Edge Functions + pg_cron), L433 (Resend + React Email), L373 (alerts run in the cloud)
- **Files:**
  - `pnpm-workspace.yaml` (add `supabase/functions`), `pnpm-lock.yaml`
  - `supabase/functions/package.json`, `supabase/functions/tsconfig.json`, `supabase/functions/vitest.config.ts`, `supabase/functions/deno.json`
  - `supabase/functions/send-expiry-alerts/index.ts`, `supabase/functions/send-expiry-alerts/handler.ts`, `supabase/functions/send-expiry-alerts/email.tsx`, `supabase/functions/send-expiry-alerts/resend.ts`, `supabase/functions/send-expiry-alerts/*.test.ts(x)`
  - `supabase/migrations/20261210000400_expiry_alerts_cron.sql`
  - `supabase/config.toml` (only the `[functions.send-expiry-alerts]` section, if needed)
- **Do:**
  - Make `supabase/functions` a workspace package `@hourglass/functions` (private) with deps `@hourglass/core` (`workspace:*`), `react`, `@react-email/components`, `@react-email/render`; devDeps `vitest`, `typescript`, `@types/react`. Scripts `lint`, `typecheck` (`tsc --noEmit`, excluding `**/index.ts` which uses Deno globals), `test` (`vitest run`).
  - `deno.json` import map so the same bare specifiers work in Deno: `@hourglass/core` → `../../packages/core/src/index.ts`, `react` / `@react-email/*` → `npm:` specifiers with the same versions as `package.json`.
  - `handler.ts` (no Deno or Node globals): `runAlertSweep({ store, mailer, today, appUrl, from })`. `store` interface: `listConfirmedTerms()` (term id, org id, end date, asset/creator names), `listSentAlerts()`, `listOrgRecipients(orgId)`, `claimAlert(termId, orgId, kind)` (inserts into `alerts`; returns false on unique conflict), `markSent(alertId)`, `releaseClaim(alertId)`. Uses `planAlerts` from `@hourglass/core`. For each due alert: claim, render email, send to org members, mark sent; on send failure release the claim so it retries tomorrow. Returns `{ sent, skipped, failed }`.
  - `email.tsx`: React Email template `ExpiryAlertEmail({ kind, assetName, creatorName, endDate, daysLeft, dashboardUrl })` with subject helper (e.g. "Usage rights for X expire in 14 days" / "Usage rights for X have expired"). Include a "Not legal advice" footer line. `renderExpiryEmail()` returns `{ subject, html, text }`.
  - `resend.ts`: `Mailer` interface `send({ from, to, subject, html, text })` and `ResendMailer` using `fetch` to `https://api.resend.com/emails` (injectable fetch).
  - `index.ts` (Deno entry, thin): `Deno.serve`, checks `Authorization: Bearer <service role key>`, builds a store from `createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)` (via `npm:@supabase/supabase-js` in the import map), `ResendMailer(RESEND_API_KEY)`, `from = ALERTS_FROM_EMAIL`, `appUrl = NEXT_PUBLIC_APP_URL`, runs `runAlertSweep` and returns the counts as JSON.
  - Migration: enable `pg_cron` and `pg_net`; schedule a daily job (`'0 13 * * *'`) named `send-expiry-alerts` that calls the function URL with `net.http_post`, reading the project URL and service role key from `vault.decrypted_secrets` (names `project_url`, `service_role_key`). Do not commit real values; document the two `vault.create_secret` calls in a SQL comment.
- **Acceptance criteria:**
  - [ ] `runAlertSweep` tests with an in-memory store and fake mailer: sends `d30`/`d14`/`d3`/`expired` at the right days; a second run on the same day sends nothing (dedup via `alerts`); unconfirmed terms never alert; a mailer failure releases the claim and counts as `failed`.
  - [ ] `ResendMailer` test with fake fetch asserts URL, auth header and body; no network.
  - [ ] Email render test: subject and HTML contain asset name, end date and the "Not legal advice" line for both an expiring and an expired alert.
  - [ ] `pnpm turbo run lint typecheck test build` passes at the root, including the new package.
  - [ ] If Deno is installed: `deno check supabase/functions/send-expiry-alerts/index.ts` passes (optional, not in CI).
  - [ ] T02's migration test still passes (the new migration creates no tables).
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/functions 2>&1 | tail -n 40`
  - `pnpm turbo run lint typecheck test 2>&1 | tail -n 40`
