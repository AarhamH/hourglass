# Hourglass MVP phases

Line ranges point into `Hourglass-Plan.md`. **Read only the ranges listed for your phase.** Don't read the whole file.

Useful ranges:
| Topic | Lines |
|---|---|
| Core loop + MVP features | 86–102 |
| Post-MVP roadmap (phases 5–8) | 104–126 |
| Meta access phases | 133–136 |
| Pricing tiers (for Stripe) | 140–147 |
| Risks (security, extraction accuracy, biometrics) | 379–394 |
| Stack overview + repo layout | 405–429 |
| Type sync between languages | 431–441 |
| Web app / extension stack table | 443–454 |
| Go worker stack table | 456–469 |
| Video matching (pHash in Postgres) | 471–474 |
| Main tables | 476–479 |
| Extension performance | 481–486 |
| Monitoring, testing, CI | 524–532 |

## Global rules (all phases)
- No face recognition or biometrics.
- No real secrets. Use `.env.example` only.
- Tests never call live Claude, Meta, Resend, Stripe or Slack. Put an interface in front of each external call and provide a fixture/mock implementation.
- Each task is one PR: reviewable in about 15 minutes, ideally under ~400 changed lines (lockfiles excluded).
- Every task must leave `main` green: lint, typecheck, test and build all pass.

---

## Phase 1: Rights ledger
**Goal:** a brand can upload a creator contract PDF, get the rights terms extracted, confirm them, see each asset's expiry status on a dashboard, and receive email alerts before expiry.
**Read:** 86–102, 379–394, 405–454, 476–479, 524–532.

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
**Read:** 86–102, 133–136, 140–147, 443–454, 476–479.

In scope: `ads` and `ad_asset_links` tables (match_method, confidence) with RLS; manual linking by partnership handle, then ad/creative ID (paste-in); the "expired and still running" state; Slack incoming-webhook alerts; a weekly digest email; a renewal email draft priced at base × usage% × months; Stripe Checkout + Customer Portal + webhooks for Starter/Growth/Agency, with plan limits enforced (asset counts).
Out of scope: the Meta API, the extension, pHash.

---

## Phase 3: Chrome extension
**Goal:** status badges inside Meta Ad Library and Ads Manager, and a warning when someone duplicates an expired or expiring ad. Also the free "Ad Age" mode.
**Read:** 100, 221–228, 443–454, 481–486.

In scope: `apps/extension` WXT MV3 + React + Shadow DOM; one batched status endpoint in `apps/web` (index on `(org_id, platform_ad_id)`); `chrome.storage.session` cache (~5 min); a debounced MutationObserver (~300 ms); a remote JSON selector config (config only, never remote code); Ad Age mode (shows each ad's run time, flags creator/partnership ads, adds a CTA); a CI job that builds the extension zip. Test against saved HTML fixtures, never live Meta.

---

## Phase 4: Go worker
**Goal:** move CPU-heavy and batch work onto the home-server Go worker.
**Read:** 409–441, 456–474, 488–518.

In scope: `apps/worker-go` (pgx, sqlc, a pgmq poll loop with visibility timeout, graceful shutdown, slog, envconfig); `internal/hashing` (ffmpeg at 1 fps → goimagehash pHash → `asset_hashes.hash bigint`, matching with `bit_count((a # b)::bit(64)) <= 10`); `internal/extract` (anthropic-sdk-go, the same JSON Schema, replacing the TS extractor via a queued job); `internal/snapshot` (chromedp audit PDFs); go-jsonschema structs from `packages/schema`; a systemd unit and a CI `go test` + build job. Tests use fixture videos and PDFs, and a mock for Claude.

---

## Phase 5: Meta ad sync and spend at risk
**Goal:** ads arrive on their own. A nightly sync pulls every live ad from connected Meta ad accounts, links them to assets, and shows how much spend is running on expired rights.
**Read:** 104–126, 133–136, 379–394, 443–454, 476–479.

In scope: a `MetaAdsClient` interface with a Graph API implementation (`ads_read`, Standard Access, pilot customers as app testers) and a fixture implementation for tests; OAuth connect/disconnect for an ad account with the token encrypted at rest; `ad_accounts` and `ad_spend` tables (daily spend per ad) with RLS; a scheduled sync job (Edge Function on pg_cron, idempotent upserts into `ads`, paging and rate-limit backoff); auto-linking new ads by partnership handle, then ad/creative ID (pHash once phase 4 lands); a "spend at risk" figure (last 30 days of spend on ads whose linked rights are expired) on the dashboard and in the weekly digest; a sync status and last-error view in settings. Tests never call live Meta.
Out of scope: pausing ads, other platforms.

---

## Phase 6: Auto-pause and contract intake
**Goal:** Hourglass can stop an expired ad, and contracts arrive without manual uploads.
**Read:** 86–102, 104–126, 379–394, 443–454.

In scope: opt-in pause rules per org ("pause when expired", "pause unless renewed within N days") as a `paused_by_rule` flow behind a `MetaAdsWriter` interface (`ads_management`), with a dry-run mode, an approval step in the UI, an audit_log row per action and an undo; e-signature intake via webhooks (DocuSign, PandaDoc, Dropbox Sign) behind an `ESignProvider` interface, verifying signatures and feeding the existing extraction flow; a per-org inbound email address (Resend inbound or similar) that accepts PDF attachments; a watched Google Drive folder (poll with a cursor). Every external call is mocked in tests.
Out of scope: agency workspaces, creator portal.

---

## Phase 7: Agency workspaces and integrations
**Goal:** one agency login manages many brands, and Hourglass fits into the tools teams already use.
**Read:** 104–126, 140–147, 443–454, 476–479.

In scope: brands (workspaces) under an org with per-brand RLS, a brand switcher and per-client roles; a read-only client view; a white-labeled monthly "rights health" report (PDF and email) per brand; per-brand Agency billing in Stripe; Microsoft Teams alerts (incoming webhook) next to Slack; an ICS calendar feed of expiries per brand (signed URL); a public REST API with API keys and outbound webhooks (`term.expiring`, `ad.expired_running`, `ad.paused`). Plan limits come from the `FEATURES` registry in `packages/core`.
Out of scope: Zapier/Make apps (build on the public API later).

---

## Phase 8: Creator renewals and more platforms
**Goal:** renewals close inside Hourglass, and coverage extends beyond Meta.
**Read:** 104–126, 140–147, 379–394, 443–454.

In scope: a creator renewal portal (tokenized link, no creator account) where the creator reviews the proposed terms, e-signs and is paid through Stripe Connect, writing a new confirmed rights term and an audit trail; a per-renewal platform fee; a proof-of-rights PDF per ad (contract clause, term dates, ad snapshots, pause history; uses the phase 4 snapshot worker if present); a `TikTokAdsClient` (TikTok Business API, Spark Ads) with fixtures, feeding the same ads and spend tables; CSV import of creators and terms from creator platforms (Billo, Insense, #paid, Grin, Aspire, CreatorIQ export formats). Tests never call live TikTok or Stripe.
Later (not yet phased): YouTube/Google Ads, Pinterest, Snap; Zapier/Make; Asana/Linear/Jira renewal tasks; more rights types (music, stock, model releases, AI voice/likeness).

