# Phase 2 tasks

<!-- Written by hg-planner. Keep each task block self-contained: the developer reads ONLY its own block. -->

Summary: Connect confirmed rights to the ads that are actually running, and turn expiries into renewals and revenue. Brands paste in ads (ad ID, creative ID, partnership handle) and link them to assets by handle or by ID. Ads whose rights have lapsed show as "expired and still running" and trigger email and Slack alerts. A weekly digest goes out, renewal offers are drafted at base × usage % × months, and Stripe billing (Starter/Growth/Agency) enforces asset limits. No Meta API, extension or pHash.

## Waves
- Wave 1: T01, T02
- Wave 2: T03, T04, T05
- Wave 3: T06, T07, T08
- Wave 4: T09, T10
<!-- Tasks in the same wave must have no dependencies on each other and touch disjoint files. Max 3 tasks per wave. -->

Shared-file ownership (to keep waves conflict-free):
- `pnpm-lock.yaml`, `apps/web/package.json` and `.env.example` change only in T04 (W2).
- `apps/web/lib/db/database.types.ts` and `apps/web/lib/db/migrations.test.ts` change only in T01 (W1).
- `packages/core/src/index.ts` changes only in T02 (W1).
- `apps/web/lib/routes.ts`, `apps/web/proxy.ts`, `apps/web/proxy.test.ts` and `apps/web/components/layout/app-header.tsx` change in T03 (W2), T07 (W3) and T10 (W4) only.
- `supabase/functions/send-expiry-alerts/*` and `supabase/functions/_shared/*` change only in T05 (W2). T08 only imports from them.
- Migration files use the fixed names given in each task, so they never collide.

Shared vocabulary (fixed in T01/T02, used by later tasks):
- `ads.status`: `'active' | 'paused' | 'archived'`. "Running" means `active`.
- `ad_asset_links.match_method`: `'handle' | 'ad_id' | 'creative_id' | 'manual'` (`'phash'` is also allowed by the DB check, reserved for phase 4).
- `subscriptions.plan`: `'starter' | 'growth' | 'agency'`. An org with no `active`/`trialing` subscription is on plan `free`.
- `alerts.kind` gains `'expired_running'`.

---

### T01: Add ads, ad links and subscriptions tables with RLS
- **Branch:** `mvp/p2-t01-ads-billing-schema`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L95–L98 (linking methods), L122–L129 (plans), L431 (migrations + generated types), L458–L461 (main tables, `org_id` + RLS everywhere)
- **Files:**
  - `supabase/migrations/20261211000100_ads_links_billing.sql` (new)
  - `apps/web/lib/db/database.types.ts`
  - `apps/web/lib/db/migrations.test.ts`
- **Do:**
  - In the new migration, create `public.ads`: `id uuid pk default gen_random_uuid()`, `created_at timestamptz not null default now()`, `org_id uuid not null references public.orgs(id) on delete cascade`, `platform text not null default 'meta' check (platform in ('meta'))`, `ad_id text not null`, `creative_id text`, `partnership_handle text`, `name text`, `status text not null default 'active' check (status in ('active','paused','archived'))`, `created_by uuid references auth.users(id)`, `unique (org_id, ad_id)`.
  - Create `public.ad_asset_links`: `id`, `created_at`, `org_id uuid not null ...`, `ad_id uuid not null references public.ads(id) on delete cascade`, `asset_id uuid not null references public.assets(id) on delete cascade`, `match_method text not null check (match_method in ('handle','ad_id','creative_id','manual','phash'))`, `confidence numeric(3,2) not null check (confidence >= 0 and confidence <= 1)`, `linked_by uuid references auth.users(id)`, `unique (ad_id, asset_id)`.
  - Create `public.subscriptions`: `id`, `created_at`, `updated_at timestamptz not null default now()`, `org_id uuid not null unique references public.orgs(id) on delete cascade`, `stripe_customer_id text not null unique`, `stripe_subscription_id text unique`, `plan text not null check (plan in ('starter','growth','agency'))`, `status text not null` (Stripe status string), `current_period_end timestamptz`.
  - Add `alter table public.orgs add column slack_webhook_url text;` and `alter table public.creators add column email text;`.
  - Replace the `alerts.kind` check so it also allows `'expired_running'` (drop the existing constraint by its generated name `alerts_kind_check`, add the new one).
  - Add `org_id` indexes for the three new tables, plus `ads (org_id, partnership_handle)` and `ad_asset_links (asset_id)`.
  - Enable RLS on all three new tables. `ads` and `ad_asset_links`: select/insert/update/delete policies using `public.is_org_member(org_id)` (same pattern as `creators`). `subscriptions`: select policy only (writes happen with the service role from the Stripe webhook). Add `orgs_update` on `public.orgs` for update using/with check `public.is_org_member(id)` so members can save the Slack webhook URL.
  - Update the hand-written `database.types.ts` in the same shape as existing tables: `Row`/`Insert`/`Update`/`Relationships` for `ads`, `ad_asset_links`, `subscriptions`; new nullable columns `orgs.slack_webhook_url`, `creators.email`. Keep the header comment.
  - In `migrations.test.ts`, raise the "finds tables" minimum to 11 and add assertions: `ads` has `unique (org_id, ad_id)`; `ad_asset_links` match_method check lists `handle`, `ad_id`, `creative_id`, `manual`; `subscriptions` has no `insert`/`update`/`delete` policy; the SQL contains `'expired_running'`.
- **Acceptance criteria:**
  - [ ] The existing per-table loop (org_id declared, RLS enabled, policy present) passes for `ads`, `ad_asset_links`, `subscriptions`.
  - [ ] New assertions in `migrations.test.ts` pass.
  - [ ] `Row<"ads">`, `Row<"ad_asset_links">`, `Row<"subscriptions">` typecheck in `apps/web`.
  - [ ] No other files changed.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T02: Add core logic for handle matching, ad rights status, renewal pricing and plans
- **Branch:** `mvp/p2-t02-core-ads-renewals-plans`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L88–L90 (status incl. expired & running), L95–L98 (linking order), L102 (renewal = base × usage % × months), L122–L129 (plans)
- **Files:**
  - `packages/core/src/handles.ts`, `packages/core/src/linking.ts`, `packages/core/src/ad-status.ts`, `packages/core/src/renewal.ts`, `packages/core/src/plans.ts` (new)
  - `packages/core/src/ads.test.ts`, `packages/core/src/renewal.test.ts`, `packages/core/src/plans.test.ts` (new)
  - `packages/core/src/index.ts`
- **Do:**
  - `handles.ts`: `normalizeHandle(input: string): string | null`. Trim, lowercase, strip a leading `@`, strip `https://(www.)instagram.com/` or `https://(www.)tiktok.com/@` prefixes and trailing `/`. Return `null` for empty results or anything that is not `[a-z0-9._]{1,30}`.
  - `linking.ts`: export `MATCH_METHODS = ["handle","ad_id","creative_id","manual"] as const`, `type MatchMethod`, and `MATCH_CONFIDENCE: Record<MatchMethod, number>` (`ad_id` 1, `creative_id` 1, `manual` 1, `handle` 0.9). Export `suggestHandleLinks(ads: {id: string; partnershipHandle: string | null}[], assets: {id: string; creatorHandle: string | null}[], existing: {adId: string; assetId: string}[]): {adId; assetId; matchMethod: "handle"; confidence: number}[]`. Compare with `normalizeHandle`. Confidence is 0.9 when the creator has exactly one asset and 0.5 when they have several. Skip pairs already in `existing`.
  - `ad-status.ts`: `type AdStatus = "active" | "paused" | "archived"`, `isRunning(status)`. `type AdRightsStatus = RightsStatus | "expired_running" | "unlinked"`. `adRightsStatus({ status, linkedEndDates, today })`: `unlinked` when there are no links; otherwise the worst `getRightsStatus` across linked end dates (order expired > expiring > unknown > ok), and `expired` becomes `expired_running` when the ad is running. Also export `expiredRunningTermIds({ terms: {id; assetId; endDate}[], links: {adId; assetId}[], ads: {id; status}[], today }): string[]` (deduplicated, sorted).
  - `renewal.ts`: `renewalPriceCents({ baseCents, usagePercent, months }): number` = `Math.round(baseCents * usagePercent / 100 * months)`. Throw `RangeError` when `baseCents` < 0 or is not an integer, when `usagePercent` is outside 0–100, or when `months` is not an integer ≥ 1. Add `formatUsd(cents): string` (`$1,234.50`).
  - `plans.ts`: `type PlanId = "free" | "starter" | "growth" | "agency"`. `PLANS: Record<PlanId, { label; priceUsd; assetLimit: number | null; slack: boolean; renewals: boolean }>`: free (0, 10 assets, no Slack, no renewals), starter (49, 50, false, false), growth (149, 250, true, true), agency (349, null = unlimited, true, true). Export `planAllows(plan, feature: "slack" | "renewals")`, `canAddAssets(plan, current, adding): boolean`, and `planFromSubscription(sub: { plan: string; status: string } | null): PlanId` (`free` unless status is `active` or `trialing` and the plan is a known paid plan).
  - Re-export everything from `index.ts`. Do not change `AlertKind` in `alerts.ts`.
- **Acceptance criteria:**
  - [ ] `normalizeHandle` tests cover `@Name`, profile URLs, whitespace, and invalid input returning `null`.
  - [ ] `suggestHandleLinks` tests cover a single-asset creator (0.9), a multi-asset creator (0.5), skipping existing links, and ads with no handle.
  - [ ] `adRightsStatus` tests cover unlinked, ok, expiring, expired+paused → `expired`, expired+active → `expired_running`, and mixed links (worst wins).
  - [ ] `expiredRunningTermIds` returns only terms past their end date that are linked to an active ad.
  - [ ] Renewal tests cover the formula, rounding, and every `RangeError` case. Plan tests cover limits at the boundary, unlimited agency, and `planFromSubscription` for null, canceled, and unknown plans.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/core 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T03: Add the ads page with paste-in ad entry
- **Branch:** `mvp/p2-t03-ads-page`
- **Depends on:** T01, T02
- **Plan refs:** Hourglass-Plan.md L95–L97 (partnership handle, pasted ad/creative IDs), L116 (Phase A: no API, manual), L430–L431 (shadcn + TanStack Table, supabase-js as the user with RLS)
- **Files:**
  - `apps/web/app/(app)/ads/page.tsx`, `apps/web/app/(app)/ads/actions.ts`, `apps/web/app/(app)/ads/actions.test.ts` (new)
  - `apps/web/lib/ads/paste.ts`, `apps/web/lib/ads/paste.test.ts` (new)
  - `apps/web/lib/data/ads.ts`, `apps/web/lib/data/ads.test.ts` (new)
  - `apps/web/components/screens/ads-screen.tsx` (new)
  - `apps/web/components/ads/ads-table.tsx`, `apps/web/components/ads/paste-ads-form.tsx` (new)
  - `apps/web/lib/routes.ts`, `apps/web/proxy.ts`, `apps/web/proxy.test.ts`, `apps/web/components/layout/app-header.tsx`
- **Do:**
  - `routes.ts`: add `ads: "/ads"` and `adDetail: (id: string) => \`/ads/${id}\``. Add an "Ads" nav item after Contracts in `app-header.tsx`. Add `"/ads/:path*"` to the proxy matcher and a test that `/ads` is protected.
  - `lib/ads/paste.ts`: `parseAdPaste(text: string): { rows: { adId: string; creativeId: string | null; partnershipHandle: string | null; name: string | null }[]; errors: { line: number; message: string }[] }`. One ad per line, comma- or tab-separated: `ad_id[, creative_id[, handle[, name]]]`. `ad_id`/`creative_id` must be digits (5–25 chars). Handles go through `normalizeHandle` from `@hourglass/core`. Skip blank lines, dedupe by `ad_id`, and cap at 200 rows.
  - `lib/data/ads.ts`: `loadAds(session)` returns ads for the org (newest first) with a `linkCount` (select `ad_asset_links` ids for the org and count per ad in JS). Use `unwrap` from `lib/data/result.ts` and types from `Row<"ads">`.
  - `app/(app)/ads/actions.ts`: `pasteAds` server action (`FormStateAction`). Read the textarea with the `lib/forms.ts` helpers, parse it, and upsert into `ads` with `onConflict: "org_id,ad_id"` (`ignoreDuplicates: false`, so creative ID, handle and name update). Set `org_id` and `created_by` from the session. Return the counts and the parse errors in form state, then `revalidatePath(routes.ads)`.
  - `page.tsx`: `getSession()`, `loadAds`, render `<AdsScreen ads pasteAction={pasteAds} />`.
  - `AdsScreen`: `PageHeader`, the paste form (textarea with a format hint, `SubmitButton`, `FormAlert` showing line errors), and `AdsTable` (columns: name, ad ID, creative ID, handle `@x`, status `Pill`, links count; each row links to `routes.adDetail(id)`). Use `EmptyState` when there are no ads. Use only `components/common` and `components/ui` primitives.
- **Acceptance criteria:**
  - [ ] Pasting `123456789, 987654321, @Jane.Doe, Summer hook` creates one ad with handle `jane.doe`. Pasting it again updates rather than duplicates.
  - [ ] Bad lines are reported by line number and good lines are still saved.
  - [ ] `/ads` redirects signed-out users to login (proxy test).
  - [ ] Tests cover `parseAdPaste` edge cases, `loadAds` link counts (with `test/fake-supabase.ts`), and the action (org scoping, error state).
  - [ ] `pnpm turbo run build --filter=@hourglass/web` succeeds.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T04: Add the Stripe billing gateway and webhook sync
- **Branch:** `mvp/p2-t04-stripe-gateway-webhook`
- **Depends on:** T01, T02
- **Plan refs:** Hourglass-Plan.md L122–L129 (plans and prices), L436 (Stripe Checkout, Customer Portal, webhooks)
- **Files:**
  - `apps/web/package.json`, `pnpm-lock.yaml` (add `stripe`)
  - `.env.example`
  - `apps/web/lib/env/server.ts`, `apps/web/lib/env/env.test.ts`
  - `apps/web/lib/billing/types.ts`, `apps/web/lib/billing/stripe.ts`, `apps/web/lib/billing/fixture.ts`, `apps/web/lib/billing/index.ts` (new)
  - `apps/web/lib/billing/webhook.ts`, `apps/web/lib/billing/webhook.test.ts`, `apps/web/lib/billing/billing.test.ts` (new)
  - `apps/web/app/api/stripe/webhook/route.ts` (new)
- **Do:**
  - `pnpm --filter @hourglass/web add stripe`.
  - `.env.example`: add `BILLING=fixture`, `STRIPE_SECRET_KEY=sk_test_placeholder`, `STRIPE_WEBHOOK_SECRET=whsec_placeholder`, `STRIPE_PRICE_STARTER=price_starter_placeholder`, `STRIPE_PRICE_GROWTH=price_growth_placeholder`, `STRIPE_PRICE_AGENCY=price_agency_placeholder`.
  - `lib/env/server.ts`: `billingConfig()` returns `{ kind: "fixture" } | { kind: "stripe"; secretKey; webhookSecret; prices: Record<"starter"|"growth"|"agency", string> }`, following the `extractorConfig` pattern. Test it in `env.test.ts`.
  - `lib/billing/types.ts`: `PaidPlan = Exclude<PlanId, "free">`. A `BillingGateway` interface: `createCheckoutSession({ orgId, plan, customerId: string | null, email, successUrl, cancelUrl }): Promise<{ url: string }>`, `createPortalSession({ customerId, returnUrl }): Promise<{ url: string }>`, `parseWebhook(rawBody: string, signature: string | null): BillingEvent`. `BillingEvent` is a union of `{ type: "subscription_upserted"; orgId: string | null; customerId; subscriptionId; plan: PaidPlan | null; status; currentPeriodEnd: string | null }`, `{ type: "subscription_deleted"; subscriptionId }` and `{ type: "ignored" }`.
  - `lib/billing/stripe.ts`: `StripeGateway` wraps the SDK. Checkout runs in `mode: "subscription"` with `client_reference_id` and `metadata.org_id` and `subscription_data.metadata.org_id` set to the org. The webhook uses `stripe.webhooks.constructEvent` and maps `checkout.session.completed`, `customer.subscription.created|updated|deleted` to `BillingEvent`. Map the price ID to the plan via the configured prices. Take the Stripe client in the constructor so tests can pass a stub.
  - `lib/billing/fixture.ts`: `FixtureGateway` returns local URLs (`${appUrl}/settings?checkout=fixture&plan=...`) and parses a JSON body as a `BillingEvent` (for local dev only). `lib/billing/index.ts`: `getBillingGateway()` picks the implementation from `billingConfig()`.
  - `lib/billing/webhook.ts`: `applyBillingEvent(db: SubscriptionStore, event)`, where `SubscriptionStore` has `upsertByOrg(row)`, `updateBySubscriptionId(id, patch)` and `findOrgByCustomer(customerId)`. Upsert on `org_id`. Resolve the org from the customer when `orgId` is missing. On delete, set `status = 'canceled'`. Provide `supabaseSubscriptionStore(adminDb)`.
  - `app/api/stripe/webhook/route.ts`: `POST` reads `await req.text()` and the `stripe-signature` header, then calls `getBillingGateway().parseWebhook` and `applyBillingEvent(supabaseSubscriptionStore(createAdminClient()), ...)`. Return 400 on signature failure and 200 otherwise. Set `export const runtime = "nodejs"`. Do not add it to the proxy matcher.
- **Acceptance criteria:**
  - [ ] Tests never hit the network. `StripeGateway` is tested with a stubbed Stripe client: checkout params include the org metadata and the right price, and each mapped webhook event type produces the right `BillingEvent`. An unknown price gives `plan: null`, and an invalid signature throws.
  - [ ] `applyBillingEvent` tests cover create, update (plan change), delete → canceled, and resolving the org from the customer ID.
  - [ ] `billingConfig` tests cover fixture as the default and the error on missing Stripe vars.
  - [ ] No real keys anywhere. `.env.example` uses placeholders only.
  - [ ] `pnpm turbo run build --filter=@hourglass/web` succeeds.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T05: Alert on expired-and-still-running ads, and send alerts to Slack
- **Branch:** `mvp/p2-t05-running-alerts-slack`
- **Depends on:** T01, T02
- **Plan refs:** Hourglass-Plan.md L88–L90 (expired & running → alerts), L101 (Slack + email alerts at 30/14/3 days and expired-and-running), L127 (Slack on Growth), L433 (Edge Functions + pg_cron), L435 (Slack incoming webhooks)
- **Files:**
  - `supabase/functions/_shared/slack.ts`, `supabase/functions/_shared/slack.test.ts` (new)
  - `supabase/functions/send-expiry-alerts/handler.ts`, `supabase/functions/send-expiry-alerts/handler.test.ts`
  - `supabase/functions/send-expiry-alerts/email.tsx`, `supabase/functions/send-expiry-alerts/email.test.tsx`
  - `supabase/functions/send-expiry-alerts/index.ts`
- **Do:**
  - `_shared/slack.ts`: `type SlackNotifier = { post(webhookUrl: string, message: { text: string }): Promise<void> }` and `class WebhookSlackNotifier` that takes an injected `FetchLike` (same pattern as `send-expiry-alerts/resend.ts`). It POSTs JSON and throws on a non-2xx response. It refuses URLs that do not start with `https://hooks.slack.com/`. Export `formatSlackAlert({ kind, assetName, creatorName, endDate, daysLeft, adCount, dashboardUrl })`, which returns plain text with a Slack link (`<url|Open Hourglass>`).
  - `handler.ts`: extend `AlertStore` with `listRunningLinks(): Promise<{ termId: string; adCount: number }[]>` (confirmed terms linked via `ad_asset_links` to `ads.status = 'active'`) and `getOrgChannels(orgId): Promise<{ slackWebhookUrl: string | null; plan: PlanId }>`. Extend `ConfirmedTerm` with `assetId`. Change `claimAlert` to accept `AlertKind | "expired_running"`.
  - After the existing threshold plan, compute expired-and-running terms (end date before today and present in `listRunningLinks`) and process them as kind `expired_running` with the same claim/markSent/releaseClaim flow. They are deduplicated by the existing `unique (rights_term_id, kind)`.
  - Delivery per alert: email as today. Also post to Slack when `slackWebhookUrl` is set and `planAllows(plan, "slack")`. If Slack fails but email succeeds, still mark the alert sent and count `slackFailed`. Add `slack: SlackNotifier` to `SweepDeps` and return `{ sent, skipped, failed, slackFailed }`.
  - `email.tsx`: add copy for `expired_running`. The subject is `Expired and still running: <asset>`, and the body says how many active ads use the asset and to pause them or renew.
  - `index.ts`: implement the new store methods with the service-role client. Read the plan from `subscriptions` via `planFromSubscription`. Wire `new WebhookSlackNotifier(fetch)`. No new env vars.
- **Acceptance criteria:**
  - [ ] Handler tests (in-memory store, fake mailer, fake Slack) cover: an expired term linked to an active ad produces one `expired_running` email; a paused-only link produces none; a second run sends nothing (already claimed); Slack is posted for growth/agency and not for free/starter or a null URL; a Slack failure still marks the alert sent; all existing tests still pass.
  - [ ] Slack tests cover the JSON body, the error on non-2xx, and rejection of a non-Slack URL. No real network.
  - [ ] Email test snapshot/assertions cover the `expired_running` subject.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/functions 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T06: Link ads to assets by handle, ad ID or creative ID, and show ad rights status
- **Branch:** `mvp/p2-t06-ad-asset-linking`
- **Depends on:** T03
- **Plan refs:** Hourglass-Plan.md L88–L90 (status on every ad), L95–L99 (linking order: handle, then ad/creative ID; no face recognition), L460 (`ad_asset_links` with match method and confidence)
- **Files:**
  - `apps/web/app/(app)/ads/[id]/page.tsx`, `apps/web/app/(app)/ads/[id]/actions.ts`, `apps/web/app/(app)/ads/[id]/actions.test.ts` (new)
  - `apps/web/app/(app)/ads/actions.ts`, `apps/web/app/(app)/ads/actions.test.ts` (add `autoLinkByHandle`)
  - `apps/web/lib/ads/linking.ts`, `apps/web/lib/ads/linking.test.ts` (new)
  - `apps/web/lib/data/ad-detail.ts`, `apps/web/lib/data/ad-detail.test.ts` (new)
  - `apps/web/lib/data/ads.ts`, `apps/web/lib/data/ads.test.ts` (add rights status per ad)
  - `apps/web/components/screens/ad-detail-screen.tsx` (new), `apps/web/components/screens/ads-screen.tsx`
  - `apps/web/components/ads/ad-links-list.tsx`, `apps/web/components/ads/link-asset-form.tsx`, `apps/web/components/ads/ad-rights-badge.tsx` (new), `apps/web/components/ads/ads-table.tsx`
- **Do:**
  - `lib/ads/linking.ts`: `planHandleLinks({ ads, assets, creators, existing })` maps DB rows to `suggestHandleLinks` from `@hourglass/core` (the asset's creator handle comes from `assets.creator_id → creators.handle`) and returns insert rows `{ org_id, ad_id, asset_id, match_method: "handle", confidence }`. `manualLinkRow({ orgId, adId, assetId, method: "ad_id" | "creative_id" | "manual", userId })` uses `MATCH_CONFIDENCE`.
  - `autoLinkByHandle` action on `/ads`: load the org's ads, assets, creators and existing links, insert the planned rows (`onConflict: "ad_id,asset_id", ignoreDuplicates: true`), and report "Linked N ads". Add an "Auto-link by handle" button to `AdsScreen`.
  - `lib/data/ads.ts`: load the linked assets' confirmed term end dates and add `rightsStatus: AdRightsStatus` per ad via `adRightsStatus`. `AdRightsBadge` renders it with the existing tone maps (`expired_running` uses the red/danger tone, labelled "Expired & running"; `unlinked` is neutral). Add the column to `AdsTable`.
  - `/ads/[id]` page: `loadAdDetail(session, id, today)` returns the ad, its links (asset name, creator, method, confidence, term end date, status) and the org's assets for the picker. Call `notFound()` when the ad is missing. `AdDetailScreen` shows the header with `AdRightsBadge`, `AdLinksList` (method + confidence as a percent, an unlink button), and `LinkAssetForm` (`NativeSelect` asset + `NativeSelect` method: "Ad ID", "Creative ID", "Manual"). Add a status select (active/paused/archived).
  - Server actions in `[id]/actions.ts`: `linkAsset`, `unlinkAsset`, `setAdStatus`. Each validates input with the `lib/forms.ts` helpers, scopes by `org_id`, writes an `audit_log` row (`entity_type: "ad"`), and revalidates `/ads` and the detail route.
- **Acceptance criteria:**
  - [ ] Auto-link links an ad whose handle is `@Jane.Doe` to the assets of the creator with handle `jane.doe` (confidence 0.9 for one asset, 0.5 for several). Re-running creates no duplicates.
  - [ ] The ads table shows "Expired & running" for an active ad linked to an asset whose confirmed term ended before today, and "Expired" once the ad is paused.
  - [ ] Manual linking stores `match_method` and confidence 1. Unlinking removes the row. Each action writes an audit row.
  - [ ] Tests cover `planHandleLinks`, `loadAdDetail` (including not-found), `loadAds` status, and all four actions with `test/fake-supabase.ts`.
  - [ ] `pnpm turbo run build --filter=@hourglass/web` succeeds.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T07: Add the settings page with plan checkout, customer portal and Slack webhook
- **Branch:** `mvp/p2-t07-settings-billing-slack`
- **Depends on:** T03, T04
- **Plan refs:** Hourglass-Plan.md L122–L129 (plans), L435 (Slack incoming webhooks), L436 (Stripe Checkout + Customer Portal, no billing screens to build)
- **Files:**
  - `apps/web/app/(app)/settings/page.tsx`, `apps/web/app/(app)/settings/actions.ts`, `apps/web/app/(app)/settings/actions.test.ts` (new)
  - `apps/web/lib/data/plan.ts`, `apps/web/lib/data/plan.test.ts` (new)
  - `apps/web/lib/data/settings.ts`, `apps/web/lib/data/settings.test.ts` (new)
  - `apps/web/lib/settings/slack-url.ts`, `apps/web/lib/settings/slack-url.test.ts` (new)
  - `apps/web/components/screens/settings-screen.tsx` (new)
  - `apps/web/components/settings/plan-cards.tsx`, `apps/web/components/settings/slack-webhook-form.tsx` (new)
  - `apps/web/lib/routes.ts`, `apps/web/proxy.ts`, `apps/web/proxy.test.ts`, `apps/web/components/layout/app-header.tsx`
- **Do:**
  - `routes.ts`: add `settings: "/settings"`. Add a "Settings" nav item. Add `"/settings/:path*"` to the proxy matcher, with a test.
  - `lib/data/plan.ts`: `loadOrgPlan(session): Promise<{ plan: PlanId; customerId: string | null; status: string | null; currentPeriodEnd: string | null }>`. Select the org's `subscriptions` row (`maybeSingle`) and use `planFromSubscription` from `@hourglass/core`. Later tasks reuse this.
  - `lib/data/settings.ts`: `loadSettings(session)` returns `{ plan info, assetCount (count of org assets), slackWebhookUrl }`.
  - `lib/settings/slack-url.ts`: `parseSlackWebhookUrl(raw)` returns `{ ok: true, value: string | null } | { ok: false, error }`. Empty means clear. Otherwise the URL must be `https://hooks.slack.com/services/...`.
  - Actions: `startCheckout` (reads the `plan` field, which must be starter/growth/agency, calls `getBillingGateway().createCheckoutSession` with `successUrl`/`cancelUrl` built from `appUrl()` + `routes.settings`, then `redirect(url)`), `openPortal` (requires a `customerId`, otherwise returns an error, then `redirect(portalUrl)`), `saveSlackWebhook` (`FormStateAction`, which updates `orgs.slack_webhook_url` for `session.orgId`).
  - `SettingsScreen`: `PageHeader`; `PlanCards` shows the three paid plans from `PLANS` (price, asset limit, Slack/renewals). Mark the current plan, show a "Choose" submit button per plan wired to `startCheckout`, and a "Manage billing" button wired to `openPortal` when subscribed. Show the "N of M assets used" line. `SlackWebhookForm` uses `FormField` + `SubmitButton` + `FormAlert`; it is disabled with an upgrade note when `!planAllows(plan, "slack")`. Show a notice from the `?checkout=success|cancel` search param.
- **Acceptance criteria:**
  - [ ] With `BILLING=fixture`, choosing a plan redirects to the fixture URL. Tests assert that the gateway was called with the org ID and plan (the gateway is mocked, no network).
  - [ ] `openPortal` without a subscription returns an error and does not redirect.
  - [ ] An invalid Slack URL is rejected. A valid one is saved scoped to the org, and an empty value clears it.
  - [ ] `loadOrgPlan` returns `free` with no row or a canceled row, and the paid plan when active.
  - [ ] `/settings` is proxy-protected. `pnpm turbo run build --filter=@hourglass/web` succeeds.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T08: Send a weekly digest email
- **Branch:** `mvp/p2-t08-weekly-digest`
- **Depends on:** T05
- **Plan refs:** Hourglass-Plan.md L101 (weekly digest), L433 (Edge Functions triggered by pg_cron), L434 (Resend + React Email)
- **Files:**
  - `supabase/functions/send-weekly-digest/handler.ts`, `supabase/functions/send-weekly-digest/handler.test.ts` (new)
  - `supabase/functions/send-weekly-digest/digest-email.tsx`, `supabase/functions/send-weekly-digest/digest-email.test.tsx` (new)
  - `supabase/functions/send-weekly-digest/index.ts` (new)
  - `supabase/migrations/20261211000300_weekly_digest_cron.sql` (new)
- **Do:**
  - `handler.ts`: `DigestStore` with `listOrgs(): Promise<{ orgId; orgName; slackWebhookUrl: string | null; plan: PlanId }[]>`, `listOrgTerms(orgId): Promise<{ termId; assetId; assetName; creatorName; endDate: string | null }[]>` (confirmed only), `listOrgRunning(orgId): Promise<{ assetId; activeAdCount }[]>`, `listOrgRecipients(orgId)`. `buildDigest({ terms, running, today })` (pure) returns `{ expiredRunning: Item[]; expiringSoon: Item[] (end within 14 days, using getRightsStatus "expiring"); expired: Item[]; okCount }`, each list sorted by end date. `runDigest({ store, mailer, slack, today, appUrl, from })` sends one email per org that has any expired-running, expiring or expired items (skipping empty orgs), and a one-line Slack summary when `planAllows(plan, "slack")` and a URL is set. It returns `{ sent, skipped, failed }`, and one org failing does not stop the others.
  - Import `Mailer`/`ResendMailer` from `../send-expiry-alerts/resend.ts` and `SlackNotifier`/`WebhookSlackNotifier` from `../_shared/slack.ts`. Do not modify those files.
  - `digest-email.tsx`: a React Email template with sections "Expired and still running", "Expiring in the next 14 days" and "Expired", a dashboard link, and the subject `Hourglass weekly: N need attention`.
  - `index.ts`: a `Deno.serve` entry modelled on `send-expiry-alerts/index.ts` (service-role client, `RESEND_API_KEY`, `ALERTS_FROM_EMAIL`, `APP_URL` handling identical to that file).
  - The migration schedules `send-weekly-digest` with `cron.schedule('send-weekly-digest', '0 14 * * 1', ...)` using the same vault-secret `net.http_post` pattern as `20261210000400_expiry_alerts_cron.sql`. It creates no tables.
- **Acceptance criteria:**
  - [ ] `buildDigest` tests cover classification at the 14-day boundary, expired-and-running versus expired-only, and sorting.
  - [ ] `runDigest` tests (fakes only) cover: an empty org is skipped, the email goes to all org recipients, Slack is sent only for growth/agency with a URL, and a mailer failure for one org is counted and the next org still sends.
  - [ ] Email test asserts the subject count and that all three section headings render when populated.
  - [ ] `apps/web` migrations test still passes (no new tables).
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/functions --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T09: Enforce plan asset limits on contract upload
- **Branch:** `mvp/p2-t09-plan-asset-limits`
- **Depends on:** T07
- **Plan refs:** Hourglass-Plan.md L122–L129 (Starter 50 assets, Growth 250, Agency)
- **Files:**
  - `apps/web/lib/billing/limits.ts`, `apps/web/lib/billing/limits.test.ts` (new)
  - `apps/web/app/(app)/contracts/actions.ts`, `apps/web/app/(app)/contracts/actions.test.ts`
- **Do:**
  - `lib/billing/limits.ts`: `checkAssetLimit({ plan, currentCount, adding }): { ok: true } | { ok: false; message: string }` built on `canAddAssets`/`PLANS` from `@hourglass/core`. The message names the plan and limit, e.g. "Your Starter plan tracks up to 50 assets. Upgrade in Settings to add more." Add `countOrgAssets(session)` (a `head: true, count: "exact"` select on `assets` for the org).
  - In the contract upload action, after extraction and before `persistExtraction` writes assets, load the plan with `loadOrgPlan` (`lib/data/plan.ts`) and count the distinct new asset names from the extraction. If the limit would be exceeded, do not persist. Redirect with `routes.contractsWithError(message)` and delete the uploaded storage object, following the existing failure-cleanup path in that action. Keep the rest of the flow unchanged.
- **Acceptance criteria:**
  - [ ] On `free` (limit 10) with 9 existing assets, an extraction with 2 new assets is rejected with the upgrade message and nothing is persisted. With 1 new asset it succeeds.
  - [ ] Agency (unlimited) is never blocked.
  - [ ] `limits.test.ts` covers the boundary (exactly at the limit is allowed) and the message text. Existing contracts action tests still pass, and new tests cover the reject path.
  - [ ] Only the listed files change.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T10: Draft renewal emails priced at base × usage % × months
- **Branch:** `mvp/p2-t10-renewal-draft`
- **Depends on:** T07
- **Plan refs:** Hourglass-Plan.md L88–L90 (one-click "Renew"), L102 (renewal email: base × usage % × months), L127 (renewal workflow on Growth)
- **Files:**
  - `apps/web/app/(app)/renewals/[termId]/page.tsx` (new)
  - `apps/web/lib/renewals/draft.ts`, `apps/web/lib/renewals/draft.test.ts` (new)
  - `apps/web/lib/data/renewal.ts`, `apps/web/lib/data/renewal.test.ts` (new)
  - `apps/web/components/screens/renewal-screen.tsx` (new)
  - `apps/web/components/renewals/renewal-draft-form.tsx` (new, client component)
  - `apps/web/components/dashboard/rights-table-columns.tsx`
  - `apps/web/lib/routes.ts`, `apps/web/proxy.ts`, `apps/web/proxy.test.ts`
- **Do:**
  - `routes.ts`: add `renewal: (termId: string) => \`/renewals/${termId}\``. Add `"/renewals/:path*"` to the proxy matcher, with a test.
  - `lib/data/renewal.ts`: `loadRenewalContext(session, termId)` returns the term (usage type, channels, start/end, fee_basis), the asset name, the creator name/handle/email, and the org name. Return null when the term is not found, is not in the org, or is unconfirmed.
  - `lib/renewals/draft.ts` (pure): `composeRenewalDraft({ creatorName, assetName, usageType, channels, newStart, months, baseCents, usagePercent, orgName })` returns `{ subject, body, priceCents }`, using `renewalPriceCents` and `formatUsd` from `@hourglass/core`. The body states the asset, usage type, channels, the new term (start + months), the price and the formula line ("Base $X × Y% usage × Z months"). `defaultNewStart(endDate, today)` returns the later of the day after the end date and today. Add `mailtoHref(to, subject, body)`.
  - `page.tsx`: `getSession()`, `loadRenewalContext` (`notFound()` when null), and `loadOrgPlan` (`lib/data/plan.ts`). Render `RenewalScreen`. When `!planAllows(plan, "renewals")`, the screen shows an `EmptyState` linking to `routes.settings` instead of the form.
  - `RenewalDraftForm` (client): inputs for base fee (USD), usage % (default 100) and months (default 3). It recomputes live via `composeRenewalDraft`, shows the price and the subject/body preview, and offers "Copy email" (clipboard) and "Open in mail app" (`mailtoHref` to the creator's email, disabled when there is none). Show invalid input inline (catch `RangeError`). It sends nothing server-side.
  - `rights-table-columns.tsx`: add a "Renew" link (`routes.renewal(termId)`) on confirmed rows whose status is expiring or expired.
- **Acceptance criteria:**
  - [ ] Base $1,000, 50 %, 3 months gives $1,500.00 in the price and the body.
  - [ ] `composeRenewalDraft` tests cover formula text, channels formatting, `defaultNewStart` (past and future end dates), and `mailtoHref` encoding.
  - [ ] `loadRenewalContext` returns null for an unconfirmed term or a term from another org (fake Supabase).
  - [ ] Free/Starter orgs see the upgrade empty state. Growth/Agency see the form. Expiring/expired dashboard rows show "Renew".
  - [ ] `/renewals/*` is proxy-protected. `pnpm turbo run build --filter=@hourglass/web` succeeds.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm turbo run build --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`
