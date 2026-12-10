# Hourglass MVP phases

Line ranges point into `Hourglass-Plan.md`. **Read only the ranges listed for your phase.** Don't read the whole file.

Useful ranges:
| Topic | Lines |
|---|---|
| Core loop + MVP features | 86–102 |
| Later (v2) features | 104–108 |
| Meta access phases | 115–118 |
| Pricing tiers (for Stripe) | 122–129 |
| Risks (security, extraction accuracy, biometrics) | 361–376 |
| Stack overview + repo layout | 387–411 |
| Type sync between languages | 413–423 |
| Web app / extension stack table | 425–436 |
| Go worker stack table | 438–451 |
| Video matching (pHash in Postgres) | 453–456 |
| Main tables | 458–461 |
| Extension performance | 463–468 |
| Monitoring, testing, CI | 506–514 |

## Global rules (all phases)
- No face recognition or biometrics.
- No real secrets. Use `.env.example` only.
- Tests never call live Claude, Meta, Resend, Stripe or Slack. Put an interface in front of each external call and provide a fixture/mock implementation.
- Each task is one PR: reviewable in about 15 minutes, ideally under ~400 changed lines (lockfiles excluded).
- Every task must leave `main` green: lint, typecheck, test and build all pass.

---

## Phase 1: Rights ledger
**Goal:** a brand can upload a creator contract PDF, get the rights terms extracted, confirm them, see each asset's expiry status on a dashboard, and receive email alerts before expiry.
**Read:** 86–102, 361–376, 387–436, 458–461, 506–514.

In scope:
1. **Scaffold + CI** (always task 1): pnpm workspace, Turborepo, `apps/web` Next.js App Router + Tailwind + shadcn/ui, `packages/core`, `packages/schema`, Vitest, ESLint, TS strict, and a GitHub Actions workflow running `pnpm turbo run lint typecheck test build`. Include `.env.example` and update `.gitignore` for Node.
2. **Database:** `supabase/migrations` for orgs, members, creators, contracts, rights_terms (usage_type, channels, start/end, exclusivity, fee basis, `source_quote`, `source_page`, `confirmed_by`, `confirmed_at`), assets, alerts and audit_log. Every table has `org_id` and an RLS policy. Generate TS types into `packages/schema` or `apps/web/lib/db`.
3. **Rights status logic** in `packages/core`: 🟢 ok, 🟡 expiring in 14 days or less, 🔴 expired. Include alert thresholds of 30, 14 and 3 days. Pure functions with full unit tests.
4. **Rights-terms JSON Schema** in `packages/schema`, generating Zod.
5. **Auth + org membership** (Supabase Auth, magic link). New users get an org.
6. **Contract upload:** PDF goes to Supabase Storage (private bucket) and a contract row is created.
7. **Extraction:** an `Extractor` interface with an `AnthropicExtractor` (PDF sent directly, structured output validated by the Zod schema, a quote and page for every term) and a `FixtureExtractor` for tests and dev. Model id comes from env.
8. **Confirm screen:** shows each extracted term next to its source quote and page. The user edits or confirms. Writes `confirmed_by` and adds an audit_log row. Show a "Not legal advice" notice.
9. **Expiry dashboard:** a TanStack Table of assets and rights with status badges, sorting and filtering.
10. **Email alerts:** a Supabase Edge Function on a daily pg_cron schedule finds terms crossing the 30/14/3-day thresholds or already expired, sends through Resend (React Email template), and records them in `alerts` so nothing is sent twice. Resend is mocked in tests.

Out of scope: ads, linking, the extension, Slack, Stripe, the Go worker.
Note: extraction is TypeScript in this phase so we don't run two languages early. It moves to Go in phase 4.

---

## Phase 2: Ads, linking, renewals, billing
**Goal:** connect rights to the ads that are actually running, and turn expiries into renewals and revenue.
**Read:** 86–102, 115–118, 122–129, 425–436, 458–461.

In scope: `ads` and `ad_asset_links` tables (match_method, confidence) with RLS; manual linking by partnership handle, then ad/creative ID (paste-in); the "expired and still running" state; Slack incoming-webhook alerts; a weekly digest email; a renewal email draft priced at base × usage% × months; Stripe Checkout + Customer Portal + webhooks for Starter/Growth/Agency, with plan limits enforced (asset counts).
Out of scope: the Meta API, the extension, pHash.

---

## Phase 3: Chrome extension
**Goal:** status badges inside Meta Ad Library and Ads Manager, and a warning when someone duplicates an expired or expiring ad. Also the free "Ad Age" mode.
**Read:** 100, 203–210, 425–436, 463–468.

In scope: `apps/extension` WXT MV3 + React + Shadow DOM; one batched status endpoint in `apps/web` (index on `(org_id, platform_ad_id)`); `chrome.storage.session` cache (~5 min); a debounced MutationObserver (~300 ms); a remote JSON selector config (config only, never remote code); Ad Age mode (shows each ad's run time, flags creator/partnership ads, adds a CTA); a CI job that builds the extension zip. Test against saved HTML fixtures, never live Meta.

---

## Phase 4: Go worker
**Goal:** move CPU-heavy and batch work onto the home-server Go worker.
**Read:** 391–423, 438–456, 470–500.

In scope: `apps/worker-go` (pgx, sqlc, a pgmq poll loop with visibility timeout, graceful shutdown, slog, envconfig); `internal/hashing` (ffmpeg at 1 fps → goimagehash pHash → `asset_hashes.hash bigint`, matching with `bit_count((a # b)::bit(64)) <= 10`); `internal/extract` (anthropic-sdk-go, the same JSON Schema, replacing the TS extractor via a queued job); `internal/snapshot` (chromedp audit PDFs); go-jsonschema structs from `packages/schema`; a systemd unit and a CI `go test` + build job. Tests use fixture videos and PDFs, and a mock for Claude.
