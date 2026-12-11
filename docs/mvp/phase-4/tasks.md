# Phase 4 tasks

<!-- Written by hg-planner. Keep each task block self-contained: the developer reads ONLY its own block. -->

Summary: Add the Go worker (`apps/worker-go`) that runs on the home server. It pulls jobs from Supabase pgmq and handles contract extraction (Claude via anthropic-sdk-go, which replaces the inline TS extractor through a queued job), video perceptual hashing (ffmpeg at 1 fps, then goimagehash pHash stored in `asset_hashes.hash bigint`) and audit PDF snapshots (chromedp). It ships with a systemd unit and a CI `go test` + build job. Tests use fixture videos and PDFs, an `httptest` fake for Claude and a fake for Supabase Storage. Nothing calls a live API.

## Waves
- Wave 1: T01, T02
- Wave 2: T03, T04, T05
- Wave 3: T06, T07
- Wave 4: T08, T09
- Wave 5: T10
<!-- Tasks in the same wave must have no dependencies on each other and touch disjoint files. Max 3 tasks per wave. -->

Shared-file ownership (to keep waves conflict-free):
- `apps/worker-go/go.mod` / `go.sum` change in only one task per wave: T01 (W1), T03 (W2), T06 (W3), T08 (W4), T10 (W5). Code generators (`sqlc`, `go-jsonschema`) run via `go run <module>@<version>`, so they never touch `go.mod`.
- `apps/worker-go/internal/config/config.go` and the worker section of `.env.example` are written in T01 with **every** config field for the phase. Later tasks only read them, except T07, which edits only the web `EXTRACTOR` lines of `.env.example`.
- `.github/workflows/ci.yml` changes in T01 (W1), T03 (W2), T08 (W4) and T10 (W5).
- `apps/worker-go/cmd/worker/main.go` is created in T01, gets the queue runner in T03, and each of T06, T08 and T10 adds one handler registration.
- `supabase/migrations/*`, `apps/web/lib/db/database.types.ts` and `apps/web/lib/db/migrations.test.ts` change only in T02.
- `packages/schema/*` changes only in T04.

Shared vocabulary (fixed here and repeated in each task that needs it):
- Go module path: `hourglass/worker`. Go version: the latest stable release, pinned by the `go` directive in `apps/worker-go/go.mod`. CI uses `actions/setup-go@v5` with `go-version-file: apps/worker-go/go.mod`.
- pgmq queues: `extract_contract`, `hash_asset`, `snapshot_audit`.
- Job payloads (JSON, snake_case):
  - `extract_contract`: `{ "contract_id": uuid, "org_id": uuid, "storage_path": string }`
  - `hash_asset`: `{ "asset_id": uuid, "org_id": uuid, "video_path": string }`
  - `snapshot_audit`: `{ "org_id": uuid, "requested_by": uuid | null }`
- Storage buckets: `contracts` (exists), `asset-videos` (new), `audit-snapshots` (new). Object paths always start with `<org_id>/`.
- The worker never trusts `org_id` from a payload for writes. It re-reads the owning row and uses that row's `org_id`.

---

### T01: Scaffold the Go worker with config, logging, graceful shutdown and a CI job
- **Branch:** `mvp/p4-t01-worker-scaffold`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L409–429, L456–469, L502–518
- **Files:** `apps/worker-go/go.mod`, `apps/worker-go/go.sum`, `apps/worker-go/cmd/worker/main.go`, `apps/worker-go/cmd/worker/main_test.go`, `apps/worker-go/internal/config/config.go`, `apps/worker-go/internal/config/config_test.go`, `apps/worker-go/README.md`, `.github/workflows/ci.yml`, `.env.example`, `.gitignore`
- **Do:**
  - Create the Go module `hourglass/worker` in `apps/worker-go`. Pin the latest stable Go in the `go` directive. Add only `github.com/kelseyhightower/envconfig`. `apps/worker-go` gets **no** `package.json`, so pnpm and turbo ignore it.
  - `internal/config`: `type Config struct` loaded with `envconfig.Process("WORKER", &cfg)`. Declare every field for the phase now, so later tasks never edit this file:
    - `DATABASE_URL` (required). Postgres URL for the Supabase session pooler, using the `hourglass_worker` role.
    - `SUPABASE_URL` (required) and `SUPABASE_SERVICE_ROLE_KEY` (required). Used only for the Storage HTTP API.
    - `EXTRACTOR` (`fixture`|`anthropic`, default `fixture`), `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`.
    - `CONCURRENCY` (int, default 4), `POLL_INTERVAL` (duration, default `2s`), `VISIBILITY_TIMEOUT` (duration, default `5m`), `MAX_ATTEMPTS` (int, default 5), `SHUTDOWN_TIMEOUT` (duration, default `30s`).
    - `HEALTH_ADDR` (default `127.0.0.1:8081`) and `LOG_LEVEL` (`debug`|`info`|`warn`|`error`, default `info`).
    - `FFMPEG_PATH` (default `ffmpeg`), `CHROME_PATH` (default empty, which means chromedp auto-detects) and `HASH_MAX_DISTANCE` (int, default 10).
  - Add `func Load(lookup func(string) (string, bool)) (Config, error)` so tests can inject env. It wraps envconfig, or sets env through `t.Setenv` in tests, whichever is cleaner. Validation: `EXTRACTOR=anthropic` requires a non-empty key and model; an unknown `EXTRACTOR` or `LOG_LEVEL` is an error; `CONCURRENCY` and `MAX_ATTEMPTS` must be at least 1. Error messages never include secret values.
  - `cmd/worker/main.go`: `main()` calls `run(ctx, os.Getenv-style lookup, os.Stderr) error` and exits 1 on error. `run` loads config, builds a JSON `slog` logger at the configured level, logs `worker starting` (never secrets), waits on `signal.NotifyContext(ctx, SIGINT, SIGTERM)` and logs `worker stopped`. Leave a `// handlers registered here` placeholder for later tasks.
  - `README.md`: a short purpose statement, the local run command (`go run ./cmd/worker`), the test command, and the env var list pointing to `.env.example`.
  - `.env.example`: add a `# Go worker` section listing every `WORKER_*` var with placeholder values (for example `WORKER_DATABASE_URL=postgres://hourglass_worker:password@127.0.0.1:54322/postgres`, `WORKER_SUPABASE_SERVICE_ROLE_KEY=your-service-role-key`, `WORKER_EXTRACTOR=fixture`).
  - `.gitignore`: add `apps/worker-go/bin/`.
  - `ci.yml`: add a `worker-go` job on `ubuntu-latest`. It runs `actions/checkout@v4` and `actions/setup-go@v5` (`go-version-file: apps/worker-go/go.mod`, `cache-dependency-path: apps/worker-go/go.sum`). With `working-directory: apps/worker-go` it then runs:
    - `test -z "$(gofmt -l .)"`
    - `go vet ./...`
    - `go test -race ./...`
    - `CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o bin/worker ./cmd/worker`
- **Acceptance criteria:**
  - [ ] `go build ./...`, `go vet ./...` and `go test -race ./...` pass in `apps/worker-go`.
  - [ ] Config tests cover defaults, a missing required var, the `anthropic` extractor without a key (error), an unknown extractor (error), and error text that contains no secret value.
  - [ ] `run` returns cleanly when its context is cancelled (test with a cancelled context and a valid fake env).
  - [ ] The CI file has a `worker-go` job running gofmt, vet, test and build. The existing jobs are unchanged.
  - [ ] `pnpm install --frozen-lockfile` and `pnpm format:check` still pass. The lockfile is unchanged.
- **Test commands:**
  - `cd apps/worker-go && gofmt -l . && go vet ./... && go test -race ./... 2>&1 | tail -n 40`
  - `cd apps/worker-go && CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o bin/worker ./cmd/worker`
  - `pnpm install --frozen-lockfile && pnpm format:check 2>&1 | tail -n 40`

---

### T02: Add pgmq queues, asset_hashes, worker buckets and enqueue functions
- **Branch:** `mvp/p4-t02-worker-queues-migration`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L431–441, L460–464, L471–479, L516
- **Files:** `supabase/migrations/20261212000100_worker_queues.sql`, `apps/web/lib/db/database.types.ts`, `apps/web/lib/db/migrations.test.ts`
- **Do:**
  - Write one new migration and do not edit existing ones. Existing patterns to copy: `public.is_org_member(uuid)` (in `20261210000100_core_tables.sql`) and the storage bucket and policy style in `20261210000300_contracts_storage.sql`.
  - `create extension if not exists pgmq;` then `select pgmq.create('extract_contract'); select pgmq.create('hash_asset'); select pgmq.create('snapshot_audit');`
  - `create table public.asset_hashes`: `id uuid pk default gen_random_uuid()`, `created_at timestamptz not null default now()`, `org_id uuid not null references public.orgs(id) on delete cascade`, `asset_id uuid not null references public.assets(id) on delete cascade`, `frame_index int not null check (frame_index >= 0)`, `hash bigint not null`, `unique (asset_id, frame_index)`. Add indexes on `org_id` and `asset_id`. Enable RLS and add `asset_hashes_select` for members (`using (public.is_org_member(org_id))`). There is no user insert policy because only the worker writes.
  - `alter table public.assets add column video_path text;`
  - Buckets (private), each with on-conflict upsert as in the contracts migration:
    - `asset-videos`: 200 MB limit; types `video/mp4`, `video/quicktime`, `video/webm`. Member select, insert and delete policies keyed on the first folder (`org_id`).
    - `audit-snapshots`: 20 MB limit; `application/pdf`. Member select policy only.
  - Worker role: `do $$ begin if not exists (select 1 from pg_roles where rolname = 'hourglass_worker') then create role hourglass_worker nologin; end if; end $$;` The login password is set out of band, never in git. Grants:
    - `usage` on schemas `public` and `pgmq`.
    - `select, insert, update, delete` on all tables in `pgmq` and `execute` on all functions in `pgmq`.
    - `select` on `orgs, creators, contracts, assets, rights_terms, ads`.
    - `insert, update` on `creators, assets, rights_terms`, plus `update` on `contracts`.
    - `select, insert, delete` on `asset_hashes` and `insert` on `audit_log`.
  - Add explicit RLS policies `to hourglass_worker using (true) with check (true)` on each of those public tables, named `<table>_worker`, so the worker passes RLS without `bypassrls`.
  - Enqueue functions. Each is `language plpgsql security definer set search_path = public, pgmq`. Each raises `insufficient_privilege` unless `public.is_org_member(org)` and returns the `pgmq.send` msg id (`bigint`). Revoke execute from `public` and `anon`, and grant it to `authenticated`.
    - `public.enqueue_contract_extraction(p_contract_id uuid)`: loads the contract and sends `{"contract_id","org_id","storage_path"}` to `extract_contract`.
    - `public.enqueue_asset_hash(p_asset_id uuid, p_video_path text)`: requires `p_video_path` to start with `<asset org_id>/`, sets `assets.video_path`, and sends `{"asset_id","org_id","video_path"}` to `hash_asset`.
    - `public.enqueue_audit_snapshot(p_org_id uuid)`: sends `{"org_id","requested_by": auth.uid()}` to `snapshot_audit`.
  - `public.match_asset_hashes(p_org_id uuid, p_hashes bigint[], p_max_distance int default 10) returns table(asset_id uuid, best_distance int, matched_frames int)`. It is `language sql stable` (security invoker, so RLS applies to users). It cross-joins `unnest(p_hashes)`, filters `h.org_id = p_org_id and bit_count((h.hash # q)::bit(64)) <= p_max_distance`, groups by `asset_id` and orders by `best_distance`, then `matched_frames desc`. Grant execute to `authenticated` and `hourglass_worker`.
  - Regenerate `apps/web/lib/db/database.types.ts`. Use `pnpm exec supabase gen types typescript --local > apps/web/lib/db/database.types.ts` if Docker is available. Otherwise hand-edit it to match: the new `asset_hashes` table, `assets.video_path` and the four functions under `Functions`.
  - `migrations.test.ts`: raise the table count to `>= 12`. Add tests that check, from the SQL text:
    - all three `pgmq.create` calls are present;
    - `asset_hashes` declares `unique (asset_id, frame_index)` and `hash bigint not null`;
    - each `enqueue_*` function is `security definer` and calls `is_org_member`;
    - `match_asset_hashes` uses `bit_count(` and `::bit(64)`.
- **Acceptance criteria:**
  - [ ] The migration applies cleanly with `pnpm exec supabase db reset` when local Supabase is running. Do it as a manual check if Docker is available and note the result in the PR.
  - [ ] The existing per-table tests (org_id, RLS, policy) pass for `asset_hashes`.
  - [ ] The new migration tests pass, and web lint, typecheck and test are green.
  - [ ] No secrets or passwords appear in the migration.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 40`

---

### T03: Add the pgmq poll loop with visibility timeout, retries and sqlc setup
- **Branch:** `mvp/p4-t03-queue-runner`
- **Depends on:** T01, T02
- **Plan refs:** Hourglass-Plan.md L431–441, L456–461, L466, L504–507
- **Files:** `apps/worker-go/go.mod`, `apps/worker-go/go.sum`, `apps/worker-go/sqlc.yaml`, `apps/worker-go/internal/db/**` (queries + generated code + optional `schema/00_supabase_stubs.sql`), `apps/worker-go/internal/queue/**`, `apps/worker-go/internal/health/**`, `apps/worker-go/cmd/worker/main.go`, `apps/worker-go/cmd/worker/main_test.go`, `.github/workflows/ci.yml`
- **Do:**
  - Add `github.com/jackc/pgx/v5` (and `pgxpool`).
  - `sqlc.yaml` (engine `postgresql`, `sql_package: pgx/v5`, output package `db` in `internal/db`). Its `schema` is `../../supabase/migrations`, so the migrations stay the single source of truth. If sqlc fails on Supabase-only objects (`auth.users`, `storage.*`, `cron.*`, `pgmq.*`), add `internal/db/schema/00_supabase_stubs.sql` with the minimal stub declarations and list it **before** the migrations directory. Never copy app tables into stubs.
  - First query file, `internal/db/queries/contracts.sql`:
    - `GetContractForJob :one`, which selects `id, org_id, storage_path, extraction_status` by id;
    - `MarkContractExtractionFailed :exec`.
  - Generate with `go run github.com/sqlc-dev/sqlc/cmd/sqlc@<pinned version> generate` and commit the output.
  - `internal/queue`:
    - `type Message struct { ID int64; ReadCount int; EnqueuedAt time.Time; Payload json.RawMessage }`.
    - `type Queue interface { Read(ctx, queue string, vt time.Duration, qty int) ([]Message, error); Archive(ctx, queue string, id int64) error }`, plus a pgx implementation using plain SQL: `select msg_id, read_ct, enqueued_at, message from pgmq.read($1, $2, $3)` and `select pgmq.archive($1, $2)`.
    - `type Handler interface { Handle(ctx, Message) error; GiveUp(ctx, Message, lastErr error) error }`.
    - `type Runner` registers handlers by queue name and polls each queue every `POLL_INTERVAL`, reading up to the free slots of a `CONCURRENCY`-sized semaphore with visibility timeout `VISIBILITY_TIMEOUT`.
    - On success, `Archive`. On error, log it and leave the message, so pgmq redelivers it after the timeout. When `ReadCount > MAX_ATTEMPTS`, call `GiveUp` and then `Archive` (a poison message is never retried forever).
    - A handler panic is recovered and treated as an error. Every message gets a per-job `slog` logger with `queue`, `msg_id` and `attempt`.
  - Graceful shutdown: when the context is cancelled, stop reading new messages and wait for in-flight jobs up to `SHUTDOWN_TIMEOUT`. Jobs still running after that are abandoned without archiving, so they get redelivered.
  - `internal/health`: an HTTP server on `HEALTH_ADDR` with `GET /healthz`. It returns 200 `{"status":"ok","last_poll":"<RFC3339>"}` when the last successful poll is within `3 x POLL_INTERVAL`, and 503 otherwise. It is used by uptime-kuma.
  - `main.go`: open a `pgxpool` from `DATABASE_URL`, start health and the runner, and shut both down on signal. No handlers are registered yet.
  - CI `worker-go` job: add a step `go run github.com/sqlc-dev/sqlc/cmd/sqlc@<same version> diff` so generated code must be up to date.
  - Tests:
    - Unit tests with an in-memory fake `Queue` cover: archive on success; no archive on error; `GiveUp` + archive when attempts exceed the max; panic recovery; the concurrency cap is respected; shutdown waits for in-flight jobs and stops reading.
    - Health handler tests with `httptest`.
    - An optional integration test against real Postgres, skipped unless `WORKER_TEST_DATABASE_URL` is set (local `supabase start`, port 54322). It sends a message, reads and archives it.
- **Acceptance criteria:**
  - [ ] `sqlc diff` is clean and the generated code is committed.
  - [ ] Runner unit tests cover success, retry, give-up, panic, concurrency and shutdown, and pass with `-race`.
  - [ ] `/healthz` returns 200 or 503 according to poll recency.
  - [ ] No test needs a database unless `WORKER_TEST_DATABASE_URL` is set.
- **Test commands:**
  - `cd apps/worker-go && go run github.com/sqlc-dev/sqlc/cmd/sqlc@<version> diff`
  - `cd apps/worker-go && gofmt -l . && go vet ./... && go test -race ./... 2>&1 | tail -n 40`

---

### T04: Add job payload JSON Schemas and generate Go structs from packages/schema
- **Branch:** `mvp/p4-t04-schema-go-structs`
- **Depends on:** T01
- **Plan refs:** Hourglass-Plan.md L427, L431–441, L463
- **Files:** `packages/schema/schemas/jobs/*.schema.json`, `packages/schema/scripts/generate.ts`, `packages/schema/scripts/generate-go.sh`, `packages/schema/package.json` (scripts only, no new deps), `packages/schema/src/generated/*`, `packages/schema/src/index.ts`, `packages/schema/src/jobs.test.ts`, `packages/schema/src/fixtures/jobs/*.json`, `apps/worker-go/internal/schema/**`
- **Do:**
  - Add three JSON Schemas (draft 2020-12, `additionalProperties: false`, all fields required) under `packages/schema/schemas/jobs/`:
    - `extract-contract.schema.json`: `{ contract_id: uuid, org_id: uuid, storage_path: string minLength 1 }`
    - `hash-asset.schema.json`: `{ asset_id: uuid, org_id: uuid, video_path: string minLength 1 }`
    - `snapshot-audit.schema.json`: `{ org_id: uuid, requested_by: uuid | null }`
  - Extend `scripts/generate.ts` so the job schemas also produce Zod validators (`extractContractJob`, `hashAssetJob`, `snapshotAuditJob`) and export them with inferred types from `src/index.ts`.
  - `scripts/generate-go.sh`:
    - Run `go run github.com/atombender/go-jsonschema@<pinned version>` with package `schema` and output into `apps/worker-go/internal/schema/`. It covers `rights-extraction.schema.json` and the three job schemas.
    - Copy the source `.json` files into `apps/worker-go/internal/schema/schemas/` byte for byte, so a Go `//go:embed` can reach them (embed can't leave the module).
    - Add the script `"generate:go": "bash scripts/generate-go.sh"`.
  - Use no new Go module dependency. The go-jsonschema output uses only the standard library. If a validator helper needs a library, put it off until T06.
  - Go tests in `internal/schema`:
    - Unmarshal `packages/schema/src/fixtures/valid-extraction.json` (copy it to `internal/schema/testdata/`) into the generated rights-extraction struct.
    - Unmarshal valid and invalid job fixtures. A missing required field must fail through the generated `UnmarshalJSON`.
    - Assert that the embedded schema files equal the source files, so drift is caught.
  - Vitest `src/jobs.test.ts`: valid and invalid fixtures for each job schema.
- **Acceptance criteria:**
  - [ ] `pnpm --filter @hourglass/schema generate` and `generate:go` are reproducible. Running them again produces no diff.
  - [ ] TS and Go tests both accept the same valid fixtures and reject the invalid ones.
  - [ ] `go.mod` and `pnpm-lock.yaml` are unchanged.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/schema 2>&1 | tail -n 40`
  - `pnpm --filter @hourglass/schema generate:go && git diff --exit-code apps/worker-go/internal/schema`
  - `cd apps/worker-go && go vet ./... && go test -race ./internal/schema/... 2>&1 | tail -n 40`

---

### T05: Add a Supabase Storage client with an httptest-backed fake
- **Branch:** `mvp/p4-t05-storage-client`
- **Depends on:** T01
- **Plan refs:** Hourglass-Plan.md L488–495, L516–517
- **Files:** `apps/worker-go/internal/storage/**`
- **Do:**
  - `type Store interface { Download(ctx, bucket, path string) (io.ReadCloser, error); Upload(ctx, bucket, path, contentType string, body io.Reader) error }`
  - `type Client` implements `Store` over `net/http` against `<SUPABASE_URL>/storage/v1/object/<bucket>/<path>`, using `Authorization: Bearer <key>` and `apikey: <key>`. Uploads use `x-upsert: false`.
  - The constructor is `New(baseURL, serviceKey string, httpClient *http.Client)`. Do **not** read config here. T06 wires it.
  - Escape path segments correctly. Reject paths containing `..` or a leading `/`. Map a 404 to an `ErrNotFound` sentinel and return other non-2xx responses as errors that include the status (never the key). Apply a default timeout when the client is nil.
  - `internal/storage/memstore.go`: an in-memory `Store` for other packages' tests.
  - Tests with `httptest.Server` cover: auth headers, URL escaping, a download body round trip, 404 giving `ErrNotFound`, a 500 error message that excludes the key, upload content type, path traversal rejection, and memstore behavior.
- **Acceptance criteria:**
  - [ ] The package uses only the standard library. `go.mod` is unchanged.
  - [ ] All tests pass with `-race`, and no test reaches the network beyond `httptest`.
- **Test commands:**
  - `cd apps/worker-go && gofmt -l . && go vet ./... && go test -race ./internal/storage/... 2>&1 | tail -n 40`

---

### T06: Run contract extraction in the worker with anthropic-sdk-go
- **Branch:** `mvp/p4-t06-worker-extract`
- **Depends on:** T03, T04, T05
- **Plan refs:** Hourglass-Plan.md L422, L437–441, L463, L466
- **Files:** `apps/worker-go/go.mod`, `apps/worker-go/go.sum`, `apps/worker-go/internal/extract/**`, `apps/worker-go/internal/db/queries/extraction.sql`, `apps/worker-go/internal/db/*.go` (regenerated), `apps/worker-go/cmd/worker/main.go`
- **Do:**
  - Add `github.com/anthropics/anthropic-sdk-go`, plus a JSON Schema validator such as `github.com/santhosh-tekuri/jsonschema/v6` if needed for the embedded schema.
  - `type Extractor interface { Extract(ctx, pdf []byte, fileName string) (schema.RightsExtraction, error) }`. There are two implementations:
    - `AnthropicExtractor{client, model}`: sends the PDF as a base64 document block and forces a tool whose `input_schema` is the embedded `rights-extraction.schema.json` (from `internal/schema/schemas`). It validates the tool input against that schema and unmarshals it into the generated struct. Mirror `apps/web/lib/extraction/anthropic.ts`, the prompt included.
    - `FixtureExtractor`: returns the bundled fixture from `internal/extract/testdata`.
    - The choice comes from `WORKER_EXTRACTOR`.
  - `internal/db/queries/extraction.sql`: creator upsert, insert assets, insert rights terms and mark the contract extracted. Mirror exactly what `apps/web/lib/contracts/persist-extraction.ts` does, including creator matching by handle and asset name dedupe. Terms are always unconfirmed. Regenerate with sqlc.
  - `ExtractHandler` (queue `extract_contract`):
    - Decode the payload into the generated job struct and load the contract with `GetContractForJob`, using **its** `org_id`.
    - Skip and archive if it is already `extracted`.
    - Download the PDF from bucket `contracts`, extract, and persist in one pgx transaction.
    - `GiveUp` calls `MarkContractExtractionFailed`.
  - Register the handler in `main.go` with the storage client (`WORKER_SUPABASE_URL`, `WORKER_SUPABASE_SERVICE_ROLE_KEY`).
  - Tests:
    - `AnthropicExtractor` against an `httptest.Server`, wired through the SDK's `option.WithBaseURL`, that returns canned `tool_use` responses: valid output; missing tool output (error); output that fails schema validation (error). Assert the request carries the document block and the forced tool.
    - Handler tests with `storage.MemStore`, `FixtureExtractor` and a fake persistence interface: the happy path; skip when already extracted; a payload org mismatch (the row's org wins); GiveUp marks the contract failed.
    - Use a small fixture PDF in `internal/extract/testdata/contract.pdf` (a hand-made minimal PDF under 2 KB).
- **Acceptance criteria:**
  - [ ] No test calls the real Anthropic API. The httptest fake is the only HTTP endpoint.
  - [ ] Persisted rows match the TS persister's shape: unconfirmed terms with `source_quote` and `source_page`, and the contract `extraction_status = 'extracted'`.
  - [ ] `sqlc diff` is clean, and all worker tests pass with `-race`.
- **Test commands:**
  - `cd apps/worker-go && go run github.com/sqlc-dev/sqlc/cmd/sqlc@<version> diff`
  - `cd apps/worker-go && gofmt -l . && go vet ./... && go test -race ./... 2>&1 | tail -n 40`

---

### T07: Enqueue contract extraction from the web app instead of extracting inline
- **Branch:** `mvp/p4-t07-web-queue-extraction`
- **Depends on:** T02
- **Plan refs:** Hourglass-Plan.md L437–441, L488–495
- **Files:** `apps/web/lib/env/server.ts`, `apps/web/lib/env/env.test.ts`, `apps/web/lib/extraction/index.ts`, `apps/web/lib/extraction/queue.ts`, `apps/web/lib/extraction/extraction.test.ts`, `apps/web/app/(app)/contracts/actions.ts`, `apps/web/app/(app)/contracts/actions.test.ts`, `apps/web/components/contracts/extraction-pending.tsx`, `apps/web/components/screens/contract-review-screen.tsx`, `.env.example` (only the web `EXTRACTOR` comment and value)
- **Do:**
  - `extractorConfig` accepts `EXTRACTOR=queue` (in addition to `fixture` and `anthropic`) and returns `{ kind: "queue" }`. Update the error message and tests.
  - `lib/extraction/queue.ts`: `enqueueExtraction(supabase, contractId)` calls `supabase.rpc("enqueue_contract_extraction", { p_contract_id: contractId })` and throws on error. In `index.ts`, export a helper `extractionMode(env)` that returns `"inline" | "queue"`.
  - In the `contracts/actions.ts` upload action, queue mode works like this after the existing upload and insert:
    - Pre-check that the org has room for at least one more asset (`checkAssetLimit` with `adding: 1`). If not, delete the contract and file as today and fail with the limit message.
    - Call `enqueueExtraction`. On failure, mark the contract `failed` and fail with "Term extraction failed. The file was saved."
    - Redirect to `routes.contractReview(contractId)`.
    - Inline mode (`fixture`/`anthropic`) keeps the current behavior unchanged, so local dev works without the worker.
  - `components/contracts/extraction-pending.tsx` (client): shown on the review screen while `extraction_status === "pending"`. It reads "Reading the contract. This page updates automatically." and calls `router.refresh()` every 3 s, up to 3 minutes, then shows a "Still working, refresh later" hint. Use the `components/common` base components (for example `EmptyState`) and follow the structure rules in `CLAUDE.md`.
  - `.env.example`: document `EXTRACTOR=fixture` with the comment `(fixture | anthropic | queue)`.
  - Tests:
    - env parsing of `queue`.
    - Action tests (existing fake Supabase in `apps/web/test/fake-supabase.ts`): queue mode calls the RPC, does not call any extractor, and redirects; an RPC error marks the contract failed; a full plan deletes the upload; inline mode is unchanged.
    - A render test of the pending component's initial text.
- **Acceptance criteria:**
  - [ ] With `EXTRACTOR=queue`, an upload enqueues exactly one job and never calls the TS extractor.
  - [ ] Inline mode behavior and its existing tests are unchanged.
  - [ ] Known limitation, noted in the PR: in queue mode the asset limit is only pre-checked, so one contract can overflow the plan.
  - [ ] Web lint, typecheck, test and build are green, and `pnpm format:check` passes.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test build --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 40`

---

### T08: Hash asset videos with ffmpeg and goimagehash
- **Branch:** `mvp/p4-t08-worker-hashing`
- **Depends on:** T03, T04, T05
- **Plan refs:** Hourglass-Plan.md L421, L462, L471–474
- **Files:** `apps/worker-go/go.mod`, `apps/worker-go/go.sum`, `apps/worker-go/internal/hashing/**` (including `testdata/clip.mp4` and `testdata/other.mp4`, each under 100 KB), `apps/worker-go/internal/db/queries/hashes.sql`, `apps/worker-go/internal/db/*.go` (regenerated), `apps/worker-go/cmd/worker/main.go`, `.github/workflows/ci.yml`
- **Do:**
  - Add `github.com/corona10/goimagehash`.
  - `Frames(ctx, ffmpegPath, videoPath, outDir) ([]string, error)` runs `ffmpeg -hide_banner -loglevel error -i <video> -vf fps=1 <outDir>/f_%05d.png` through `exec.CommandContext`. Arguments are passed as a slice, never a shell string. Cap at 600 frames.
  - `HashFile(path) (int64, error)` computes the pHash with `goimagehash.PerceptionHash` and converts the `uint64` to `int64` bit for bit (`int64(h.GetHash())`). `Distance(a, b int64) int` is `bits.OnesCount64(uint64(a ^ b))`.
  - `queries/hashes.sql`:
    - `GetAssetForJob` (id, org_id, video_path);
    - `DeleteAssetHashes`;
    - `InsertAssetHash` (`org_id, asset_id, frame_index, hash`);
    - `MatchAssetHashes`, which calls `public.match_asset_hashes($1, $2, $3)` for use in phase 5.
    - Regenerate with sqlc.
  - `HashHandler` (queue `hash_asset`):
    - Load the asset, using its `org_id`. Reject a `video_path` that doesn't start with `<org_id>/`.
    - Download from `asset-videos` into `os.MkdirTemp`, extract frames, hash them, and in one transaction delete the old hashes and insert the new ones (frame_index 0..n-1).
    - Always clean up the temp dir. `GiveUp` only logs.
  - Use no face detection or recognition of any kind. Hashes only.
  - Fixtures: two tiny MP4s made with ffmpeg `testsrc` and `smptebars` (3 s, 160x120). Commit the exact generation commands in `internal/hashing/testdata/README.md`.
  - Tests:
    - Frame count for a 3 s clip is 3 (±1).
    - Re-encode `clip.mp4` at test time (scale to 320x240, `-crf 35`) into a temp dir. Its per-frame distance to the original is `<= 10`, and every frame of `other.mp4` is `> 10` from `clip.mp4`.
    - `int64` round-trip of hashes with the top bit set.
    - Handler test with `storage.MemStore` and a fake DB.
    - Tests needing ffmpeg call `t.Skip` when it is missing **unless** `CI` is set, in which case they fail.
  - CI `worker-go` job: add `sudo apt-get update && sudo apt-get install -y --no-install-recommends ffmpeg` before `go test`.
- **Acceptance criteria:**
  - [ ] Near-duplicate frames match within distance 10 and the different video does not.
  - [ ] Hashes are stored as signed `bigint` without precision loss.
  - [ ] ffmpeg is invoked without a shell, and temp files are removed on success and error.
  - [ ] `sqlc diff` is clean and CI runs the hashing tests with ffmpeg installed.
- **Test commands:**
  - `cd apps/worker-go && go run github.com/sqlc-dev/sqlc/cmd/sqlc@<version> diff`
  - `cd apps/worker-go && gofmt -l . && go vet ./... && go test -race ./... 2>&1 | tail -n 40`

---

### T09: Add the systemd unit, build target and home server runbook for the worker
- **Branch:** `mvp/p4-t09-worker-deploy`
- **Depends on:** T03
- **Plan refs:** Hourglass-Plan.md L468, L500–518
- **Files:** `apps/worker-go/deploy/hourglass-worker.service`, `apps/worker-go/deploy/worker.env.example`, `apps/worker-go/deploy/deploy_test.go`, `apps/worker-go/Makefile`, `apps/worker-go/README.md`
- **Do:**
  - `hourglass-worker.service`:
    - `User=hourglass` and `Group=hourglass`, non-root.
    - `EnvironmentFile=/etc/hourglass/worker.env` and `ExecStart=/opt/hourglass/bin/worker`.
    - `Restart=on-failure`, `RestartSec=5`, `KillSignal=SIGTERM`, `TimeoutStopSec=45` (above the 30 s `WORKER_SHUTDOWN_TIMEOUT`).
    - Hardening: `NoNewPrivileges=yes`, `ProtectSystem=strict`, `ProtectHome=yes`, `PrivateTmp=yes`, `ReadWritePaths=/var/lib/hourglass`, `MemoryMax=4G`.
    - `WantedBy=multi-user.target`.
  - `worker.env.example`: every `WORKER_*` var with placeholders, plus a header comment to install it as `/etc/hourglass/worker.env` with `chmod 600`.
  - `Makefile` targets: `build` (`CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o bin/worker ./cmd/worker`), `test`, `vet` and `install` (copy the binary and unit, then `systemctl daemon-reload`; documented and never run in CI).
  - Add a README deploy section:
    - creating the `hourglass` user;
    - setting the `hourglass_worker` DB role password out of band (`alter role hourglass_worker with login password '...'`, run by the operator and never committed);
    - installing ffmpeg and Chromium;
    - enabling the unit;
    - pointing uptime-kuma at `http://127.0.0.1:8081/healthz`;
    - the hardening checklist from the plan.
  - `deploy_test.go`:
    - Parse the unit file and assert the key directives (non-root `User`, `EnvironmentFile`, `Restart=on-failure`, `NoNewPrivileges=yes`).
    - Assert `worker.env.example` lists exactly the env vars that `internal/config` declares, found by reflecting over the `envconfig` struct tags with the `WORKER_` prefix.
- **Acceptance criteria:**
  - [ ] `make build` produces a static linux/amd64 binary.
  - [ ] The unit runs non-root and has the hardening directives. The test enforces it.
  - [ ] `worker.env.example` stays in sync with the config struct (enforced by a test) and contains only placeholders.
  - [ ] `go.mod` and `ci.yml` are unchanged.
- **Test commands:**
  - `cd apps/worker-go && make build && go test -race ./deploy/... 2>&1 | tail -n 40`
  - `cd apps/worker-go && gofmt -l . && go vet ./... 2>&1 | tail -n 40`

---

### T10: Render audit snapshot PDFs with chromedp
- **Branch:** `mvp/p4-t10-worker-snapshot`
- **Depends on:** T03, T04, T05
- **Plan refs:** Hourglass-Plan.md L423, L464, L476–479, L495
- **Files:** `apps/worker-go/go.mod`, `apps/worker-go/go.sum`, `apps/worker-go/internal/snapshot/**` (including `templates/audit.html.tmpl` and `testdata/`), `apps/worker-go/internal/db/queries/snapshot.sql`, `apps/worker-go/internal/db/*.go` (regenerated), `apps/worker-go/cmd/worker/main.go`, `.github/workflows/ci.yml`
- **Do:**
  - Add `github.com/chromedp/chromedp`.
  - `queries/snapshot.sql`:
    - `GetOrgName`;
    - `ListRightsTermsForAudit` (creator name/handle, asset name, contract file name, usage type, channels, start/end, exclusivity, source quote/page, confirmed_at), filtered by `org_id` and ordered by `end_date nulls last`;
    - `InsertAuditLog` (`action = 'audit_snapshot.created'`, `entity_type = 'audit_snapshot'`, `after = {"path": ...}`).
    - Regenerate with sqlc.
  - `Render(data AuditData) ([]byte, error)` uses `html/template` (auto-escaping) with an embedded `audit.html.tmpl`. The page shows the org name, the generation time (UTC), a terms table with "days remaining" computed from `end_date` against an injected `now`, and the source quote with its page. The template has no external assets.
  - `type PDFRenderer interface { PDF(ctx, html []byte) ([]byte, error) }`, with a chromedp implementation: headless, `CHROME_PATH` if set, `--no-sandbox` only when an option enables it, A4 `page.PrintToPDF`, and a timeout of 60 s.
  - `SnapshotHandler` (queue `snapshot_audit`): load the org and terms, render the HTML and PDF, upload to `audit-snapshots` at `<org_id>/<RFC3339-compact timestamp>.pdf`, then insert the `audit_log` row with `actor_id = requested_by`. `GiveUp` only logs.
  - Tests:
    - A golden test of the rendered HTML (`testdata/audit.golden.html`) with a fixed `now`, including an HTML-escaping case such as a quote containing `<script>`.
    - Handler test with a fake `PDFRenderer` that returns `%PDF-1.4` bytes, `storage.MemStore` and a fake DB. Assert the upload path and the audit_log insert.
    - A chromedp test that asserts the output starts with `%PDF`. It is skipped when no Chrome is found **unless** `CI` is set. `ubuntu-latest` ships Chrome. Add a CI env or step only if needed, for example exporting `WORKER_CHROME_PATH`.
- **Acceptance criteria:**
  - [ ] The audit PDF is generated from DB rows for one org only and uploaded under that org's folder.
  - [ ] Template output is escaped. The golden test passes.
  - [ ] The real chromedp render test runs in CI and produces a valid PDF header.
  - [ ] `sqlc diff` is clean and all worker tests pass with `-race`.
- **Test commands:**
  - `cd apps/worker-go && go run github.com/sqlc-dev/sqlc/cmd/sqlc@<version> diff`
  - `cd apps/worker-go && gofmt -l . && go vet ./... && go test -race ./... 2>&1 | tail -n 40`
