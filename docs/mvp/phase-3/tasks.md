# Phase 3 tasks

<!-- Written by hg-planner. Keep each task block self-contained: the developer reads ONLY its own block. -->

Summary: Ship the Hourglass Chrome extension (`apps/extension`, WXT MV3 + React + Shadow DOM). It shows rights-status badges in Meta Ad Library and the Ads Manager ads table, warns before someone duplicates an expired or expiring ad, and has a free "Ad Age" mode that shows each Ad Library ad's run time, flags creator/partnership ads and adds a CTA. The web app gains one batched status endpoint and serves a remote JSON selector config (config only, never code). All tests run against saved HTML fixtures and never against live Meta.

## Waves
- Wave 1: T01, T02, T03
- Wave 2: T04, T05, T06
- Wave 3: T07, T08
- Wave 4: T09, T10
<!-- Tasks in the same wave must have no dependencies on each other and touch disjoint files. Max 3 tasks per wave. -->

Shared-file ownership (to keep waves conflict-free):
- `pnpm-lock.yaml`, `apps/extension/package.json`, root `package.json`, `eslint.config.mjs`, `turbo.json`, `.github/workflows/ci.yml`, `.gitignore`, `.prettierignore` and `.env.example` change only in T01 (W1). T01 declares **every** extension dependency for the whole phase, so later tasks never touch the lockfile.
- `apps/web/lib/db/migrations.test.ts` changes only in T02. `packages/schema/*` changes only in T03.
- `apps/extension/lib/config.ts` is written in T01 and read-only afterwards.
- `apps/extension/entrypoints/background.ts` is a placeholder from T01; it and `apps/extension/lib/messages.ts` are filled in by T04 (W2) and extended only by T07 (W3), which wires the selector loader from T05.
- `apps/extension/entrypoints/meta.content.tsx` is created in T07 (W3) and extended only by T09 (W4).
- `apps/extension/entrypoints/popup/*` is created only in T10 (W4).

Shared vocabulary (fixed here, used by every task):
- Status endpoint: `POST {APP_URL}/api/extension/ad-status`, body `{ "adIds": string[] }` (Meta platform ad IDs, 0–200 items, each `^\d{1,30}$`). Response 200: `{ "orgName": string | null, "statuses": Record<string, { "status": AdRightsStatus, "endDate": string | null, "adUrl": string }> }`. Ad IDs the org doesn't track are omitted. 401 `{ "error": "unauthenticated" }` when signed out; 400 `{ "error": "invalid_request" }` on a bad body. Auth is the Supabase session cookie (the extension background fetches with `credentials: "include"` and has host permission for the app origin).
- `AdRightsStatus` comes from `@hourglass/core`: `'ok' | 'unknown' | 'expiring' | 'expired' | 'expired_running' | 'unlinked'`. "Warn on duplicate" means `expired`, `expired_running` or `expiring`.
- Selector config: `GET {APP_URL}/extension/selectors.json`, validated by `metaSelectorsSchema` from `@hourglass/schema`; bundled fallback is `defaultMetaSelectors` from the same package.
- Extension config constants live in `apps/extension/lib/config.ts`: `APP_URL` (from `import.meta.env.WXT_HOURGLASS_APP_URL`, default `http://localhost:3000`), `STATUS_PATH = "/api/extension/ad-status"`, `SELECTORS_PATH = "/extension/selectors.json"`, `STATUS_CACHE_TTL_MS = 5 * 60_000`, `SELECTORS_CACHE_TTL_MS = 24 * 60 * 60_000`, `OBSERVER_DEBOUNCE_MS = 300`, `MAX_BATCH = 200`.
- Extension settings in `chrome.storage.local` key `hg:settings`: `{ statusBadges: boolean; adAge: boolean }`, defaults `{ statusBadges: true, adAge: true }`.
- Background messages (content script -> background, via `browser.runtime.sendMessage`): `{ type: "hg:get-statuses", adIds: string[] }` -> `{ ok: true, statuses, stale: boolean } | { ok: false, reason: "unauthenticated" | "network" }`; `{ type: "hg:get-selectors" }` -> `MetaSelectors`.

---

### T01: Scaffold the WXT Chrome extension and CI zip build
- **Branch:** `mvp/p3-t01-extension-scaffold`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L100 (extension overlay), L443–454 (WXT, MV3, React, Shadow DOM), L481–486 (extension performance)
- **Files:**
  - `apps/extension/package.json`, `apps/extension/wxt.config.ts`, `apps/extension/tsconfig.json`, `apps/extension/vitest.config.ts`
  - `apps/extension/lib/config.ts`, `apps/extension/lib/config.test.ts`
  - `apps/extension/entrypoints/background.ts` (placeholder only, `export default defineBackground(() => {})`)
  - `apps/extension/public/icon/{16,32,48,128}.png` (simple placeholder icons)
  - `pnpm-lock.yaml`, root `package.json` (only if a script is needed), `eslint.config.mjs`, `turbo.json`, `.github/workflows/ci.yml`, `.gitignore`, `.prettierignore`, `.env.example`
- **Do:**
  - Create package `@hourglass/extension` (private, `type: module`). Dependencies for the whole phase: `react`, `react-dom`, `@hourglass/core` (`workspace:*`), `@hourglass/schema` (`workspace:*`), `zod`. Dev dependencies: `wxt`, `@wxt-dev/module-react`, `@types/react`, `@types/react-dom`, `typescript` (`~5.9.3`), `vitest` (`^5.1.2`), `happy-dom`, `@testing-library/react`, `@testing-library/dom`, `eslint`. Match versions already used in `apps/web/package.json` where they overlap.
  - Scripts: `"postinstall": "wxt prepare"`, `"dev": "wxt"`, `"build": "wxt build"`, `"zip": "wxt zip"`, `"lint": "eslint ."`, `"typecheck": "wxt prepare && tsc --noEmit"`, `"test": "vitest run"`.
  - `wxt.config.ts`: `modules: ["@wxt-dev/module-react"]`, `manifest`: name "Hourglass", description "Usage-rights status and ad age for Meta ads.", `permissions: ["storage"]`, `host_permissions`: `https://www.facebook.com/ads/library/*`, `https://adsmanager.facebook.com/*`, `https://business.facebook.com/*`, plus `${APP_URL}/*` computed from `WXT_HOURGLASS_APP_URL` (default `http://localhost:3000`). No `content_security_policy` loosening, no remote scripts.
  - `tsconfig.json` extends `./.wxt/tsconfig.json` and keeps `strict` + `noUncheckedIndexedAccess`.
  - `vitest.config.ts`: use `WxtVitest()` from `wxt/testing`, `environment: "happy-dom"`, include `**/*.test.ts?(x)`.
  - `lib/config.ts`: export the constants listed under "Shared vocabulary" (`APP_URL` without trailing slash, `STATUS_PATH`, `SELECTORS_PATH`, `STATUS_CACHE_TTL_MS`, `SELECTORS_CACHE_TTL_MS`, `OBSERVER_DEBOUNCE_MS`, `MAX_BATCH`) and `appUrl(path: string): string`. Test that `appUrl("/x")` joins without a double slash.
  - `eslint.config.mjs`: add `apps/extension/**/*.{ts,tsx}` to `TS_SOURCES`; add `**/.wxt/**` and `**/.output/**` to ignores; add `apps/extension/lib/**/*.ts` to the explicit-module-boundary-types block (excluding tests).
  - `turbo.json`: add `.output/**` to build outputs.
  - `.gitignore` and `.prettierignore`: add `.wxt/` and `.output/`.
  - `.env.example`: add `WXT_HOURGLASS_APP_URL=http://localhost:3000` under a `# Chrome extension` comment.
  - CI: add a second job `extension` (same checkout/pnpm/node/install steps) that runs `pnpm --filter @hourglass/extension zip` and uploads `apps/extension/.output/*.zip` with `actions/upload-artifact@v4` (name `hourglass-extension`).
- **Acceptance criteria:**
  - [ ] `pnpm turbo run lint typecheck test build` passes from the root, including the new package.
  - [ ] `pnpm --filter @hourglass/extension zip` produces `apps/extension/.output/*-chrome.zip` locally.
  - [ ] The built `manifest.json` is MV3, requests only `storage` plus the listed host permissions.
  - [ ] `lib/config.test.ts` passes.
  - [ ] CI has the `extension` job with the artifact upload.
- **Test commands:**
  - `pnpm install --frozen-lockfile` (after updating the lockfile with `pnpm install`)
  - `pnpm turbo run lint typecheck test build --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm --filter @hourglass/extension zip 2>&1 | tail -n 20 && ls apps/extension/.output/*.zip`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T02: Add the batched ad-status endpoint for the extension
- **Branch:** `mvp/p3-t02-ad-status-endpoint`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L100, L481–486 (one batched request; index on `(org_id, platform_ad_id)`)
- **Files:**
  - `apps/web/lib/extension/ad-status-request.ts`, `apps/web/lib/extension/ad-status-request.test.ts` (new)
  - `apps/web/lib/data/extension-status.ts`, `apps/web/lib/data/extension-status.test.ts` (new)
  - `apps/web/app/api/extension/ad-status/route.ts`, `apps/web/app/api/extension/ad-status/route.test.ts` (new)
  - `apps/web/lib/db/migrations.test.ts`
- **Do:**
  - `lib/extension/ad-status-request.ts`: Zod schema `adStatusRequestSchema` = `{ adIds: string[] }` with 0–200 items, each matching `^\d{1,30}$`; export `parseAdStatusRequest(body: unknown)` returning `{ ok: true, adIds }` (deduplicated) or `{ ok: false }`.
  - `lib/data/extension-status.ts`: `loadExtensionStatuses({ supabase, orgId }: Session, adIds: string[], today: string)` returns `Record<string, { status: AdRightsStatus; endDate: string | null; adUrl: string }>`. Query `ads` with `.eq("org_id", orgId).in("ad_id", adIds)` (served by the existing `unique (org_id, ad_id)` index), then `ad_asset_links` for those ad UUIDs, then confirmed `rights_terms` for the linked asset IDs. Compute status with `adRightsStatus` from `@hourglass/core` and `assetEndDates` from `@/lib/ads/linking` (same as `lib/data/ads.ts`). `endDate` = earliest non-null linked end date, else `null`. `adUrl` = `appUrl() + routes.adDetail(ad.id)`. Return `{}` without querying when `adIds` is empty. Use `unwrap` from `./result`.
  - `route.ts`: `POST` handler. Create the server Supabase client, call `getCurrentOrg`; if it throws, return 401 `{ error: "unauthenticated" }`. Parse JSON (bad JSON or schema failure -> 400 `{ error: "invalid_request" }`). Return `{ orgName, statuses }` with `Cache-Control: no-store`. `today` = UTC date `YYYY-MM-DD`.
  - `migrations.test.ts`: add one assertion that the `ads` table keeps `unique (org_id, ad_id)` with a comment that it is the index for the extension status lookup (do not add a migration).
  - Tests: request parser (valid, too many IDs, non-numeric ID, dedupe); data loader with `apps/web/test/fake-supabase.ts` covering ok, expiring, expired_running, unlinked and untracked (omitted) IDs; route with `vi.mock("@/lib/supabase/server")` and `vi.mock("@/lib/auth/current-org")` for 401, 400 and 200.
- **Acceptance criteria:**
  - [ ] Signed-out POST returns 401; malformed body returns 400; 201 IDs returns 400.
  - [ ] A tracked expired ad that is `active` returns `expired_running`; untracked IDs are absent from `statuses`.
  - [ ] The loader issues exactly one `ads` query regardless of how many IDs are sent (asserted in the test).
  - [ ] No files outside the list change; no edits to `proxy.ts` or `routes.ts`.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T03: Add the Meta selector config schema and serve it from the web app
- **Branch:** `mvp/p3-t03-selector-config`
- **Depends on:** none
- **Plan refs:** Hourglass-Plan.md L481–486 (remote JSON selector config; config allowed, remote code isn't), L431–441 (JSON Schema -> Zod)
- **Files:**
  - `packages/schema/schemas/meta-selectors.schema.json` (new)
  - `packages/schema/selectors/meta-selectors.default.json` (new)
  - `packages/schema/src/generated/meta-selectors.ts` (generated)
  - `packages/schema/scripts/generate.ts`, `packages/schema/src/index.ts`, `packages/schema/src/meta-selectors.test.ts` (new), `packages/schema/src/index.test.ts` (only if the `generateSource` signature changes)
  - `apps/web/app/extension/selectors.json/route.ts`, `apps/web/app/extension/selectors.json/route.test.ts` (new)
- **Do:**
  - JSON Schema (draft 2020-12, `additionalProperties: false` everywhere) for:
    ```
    { version: 1,
      adLibrary: { card: string, adId: Extractor, startedRunning: Extractor, partnership: { selector: string, pattern: string } },
      adsManager: { root: string, row: string, adId: Extractor, duplicateTrigger: string } }
    Extractor = { selector: string, attribute?: string, pattern: string }   // pattern: regex source, capture group 1 is the value
    ```
    All strings `minLength: 1`, `version` const `1`. Patterns are plain data used with `new RegExp(pattern)`; nothing in the config is ever evaluated as code.
  - Default config JSON with best-known selectors (e.g. Ad Library ID pattern `Library ID:\\s*(\\d+)`, started-running pattern `Started running on (.+?)(?:\\s·|$)`, partnership pattern `Paid partnership|with\\s+@?\\w+`; Ads Manager ad ID from row links `selected_ad_ids=(\\d+)`, duplicate trigger `[aria-label="Duplicate"]`).
  - Refactor `scripts/generate.ts` so `generateSource(name)` handles both `rights-extraction` and `meta-selectors`, writing each to `src/generated/<name>.ts` with the same header. Keep existing rights-extraction output byte-identical.
  - `src/index.ts`: export `metaSelectorsSchema`, type `MetaSelectors`, and `defaultMetaSelectors` (the default JSON, parsed through the schema at import).
  - Tests: default config parses; each regex in the default compiles; rejects missing `adsManager.row`, extra property, wrong `version`; generated file matches `generateSource("meta-selectors")`.
  - Web route `GET /extension/selectors.json`: return `defaultMetaSelectors` as JSON with `Cache-Control: public, max-age=300`. No auth (it's public config). Test: 200, body parses with `metaSelectorsSchema`, header present.
- **Acceptance criteria:**
  - [ ] `pnpm --filter @hourglass/schema generate` produces no diff after the commit.
  - [ ] `metaSelectorsSchema.parse(defaultMetaSelectors)` succeeds; invalid shapes fail.
  - [ ] `GET /extension/selectors.json` returns the default config with the cache header.
  - [ ] No new dependencies; lockfile unchanged.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm --filter @hourglass/schema generate && git diff --exit-code packages/schema/src/generated`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/schema --filter=@hourglass/web 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T04: Add the status client, session cache and background message handler
- **Branch:** `mvp/p3-t04-status-cache`
- **Depends on:** T01, T02 (contract only; tests use mocked `fetch`)
- **Plan refs:** Hourglass-Plan.md L481–486 (one batched request, `chrome.storage.session` ~5 min, show cached badges immediately and refresh in background)
- **Files:**
  - `apps/extension/lib/status/client.ts`, `apps/extension/lib/status/client.test.ts` (new)
  - `apps/extension/lib/status/cache.ts`, `apps/extension/lib/status/cache.test.ts` (new)
  - `apps/extension/lib/status/types.ts` (new)
  - `apps/extension/lib/settings.ts`, `apps/extension/lib/settings.test.ts` (new)
  - `apps/extension/lib/messages.ts` (new)
  - `apps/extension/entrypoints/background.ts`
- **Do:**
  - `types.ts`: `AdStatusEntry = { status: AdRightsStatus; endDate: string | null; adUrl: string }` (import `AdRightsStatus` type from `@hourglass/core`), `StatusMap = Record<string, AdStatusEntry>`, and a Zod schema for the endpoint response (see "Shared vocabulary").
  - `client.ts`: `type StatusClient = { fetchStatuses(adIds: string[]): Promise<StatusResult> }`. `createHttpStatusClient(fetchImpl = fetch)` POSTs to `appUrl(STATUS_PATH)` with `credentials: "include"`, chunks into batches of `MAX_BATCH`, validates the response with Zod, maps 401 to `{ ok: false, reason: "unauthenticated" }` and network/parse failures to `reason: "network"`.
  - `cache.ts`: `createStatusCache(storage = browser.storage.session, now = Date.now)`. Stores entries per ad ID under `hg:status:<adId>` as `{ entry: AdStatusEntry | null, at: number }` (`null` = not tracked, so it isn't re-requested). `get(adIds)` returns `{ fresh, stale, missing }` using `STATUS_CACHE_TTL_MS`. `set(map, requestedIds)` writes entries and `null` for requested IDs absent from the map.
  - `getStatuses(adIds, { cache, client })`: return cached (fresh + stale) immediately; request only stale + missing IDs in one batched call; write back. Exported for testing.
  - `settings.ts`: `getSettings()`, `setSettings(partial)`, `onSettingsChanged(cb)` over `browser.storage.local` key `hg:settings` with defaults `{ statusBadges: true, adAge: true }`.
  - `messages.ts`: typed message unions and `sendMessage` helpers for `hg:get-statuses` (shape in "Shared vocabulary"; leave `hg:get-selectors` typed but unhandled; T07 wires it).
  - `background.ts`: register `browser.runtime.onMessage` for `hg:get-statuses` using `getStatuses`, responding `{ ok: true, statuses, stale }` where `stale` is true if any returned entry was stale and the refresh failed.
  - Tests with `fakeBrowser` from `wxt/testing` and a fake `fetch`: one network call for 250 IDs splits into 2 batches; fresh cache hits make zero calls; entries older than 5 minutes are refetched; 401 maps to `unauthenticated`; settings defaults and partial updates.
- **Acceptance criteria:**
  - [ ] No test calls the real network; all use an injected fetch.
  - [ ] Cached IDs within TTL never trigger a request; a page of N uncached IDs triggers ceil(N/200) requests.
  - [ ] Untracked IDs are cached as `null` and not re-requested within TTL.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T05: Add selector loading, DOM scanning and the debounced page watcher
- **Branch:** `mvp/p3-t05-dom-scan`
- **Depends on:** T01, T03
- **Plan refs:** Hourglass-Plan.md L481–486 (debounced MutationObserver ~300 ms limited to the ads table; remote JSON selector config)
- **Files:**
  - `apps/extension/lib/selectors/load.ts`, `apps/extension/lib/selectors/load.test.ts` (new)
  - `apps/extension/lib/dom/extract.ts`, `apps/extension/lib/dom/extract.test.ts` (new)
  - `apps/extension/lib/dom/scan.ts`, `apps/extension/lib/dom/scan.test.ts` (new)
  - `apps/extension/lib/dom/observe.ts`, `apps/extension/lib/dom/observe.test.ts` (new)
  - `apps/extension/test/fixtures/ad-library.html`, `apps/extension/test/fixtures/ads-manager.html` (new, hand-written trimmed snapshots, no real personal data)
  - `apps/extension/test/load-fixture.ts` (new)
- **Do:**
  - `load.ts`: `loadSelectors({ fetchImpl, storage = browser.storage.local, now })` fetches `appUrl(SELECTORS_PATH)`, validates with `metaSelectorsSchema`, caches under `hg:selectors` for `SELECTORS_CACHE_TTL_MS`. On fetch or validation failure, use the last cached valid config, else `defaultMetaSelectors`. Never `eval` or inject anything from the response.
  - `extract.ts`: `extract(el: Element, ex: Extractor): string | null` reads `ex.attribute` (or `textContent`) of the first `ex.selector` match inside `el` (or `el` itself if it matches) and returns regex capture group 1.
  - `scan.ts`: `scanAdLibrary(root, cfg)` -> `{ el, adId, startedRunningText, isPartnership }[]`; `scanAdsManager(root, cfg)` -> `{ row, adId }[]`. Skip elements without an ID. `detectPage(location)` -> `"adLibrary" | "adsManager" | null` by hostname/path.
  - `observe.ts`: `watch(target: Element, onChange: () => void, delayMs = OBSERVER_DEBOUNCE_MS)` uses a MutationObserver (`childList`, `subtree`) on the given container only, debounced; returns a `stop()` function. Ignore mutations whose target is inside an `hg-root` host (our own badges).
  - Fixtures: Ad Library page with ~4 cards (2 partnership, varying "Started running on" dates, one without an ID); Ads Manager table with ~4 rows and a Duplicate button.
  - Tests: extractor; both scanners against fixtures (loaded via `load-fixture.ts` into `document.body`); selector loader fallback order (remote valid -> cached -> default; invalid remote JSON falls back); watcher fires once for a burst of mutations within 300 ms (`vi.useFakeTimers()`), and not for mutations inside `hg-root`.
- **Acceptance criteria:**
  - [ ] Scanners return the expected ad IDs from both fixtures.
  - [ ] Ten mutations within 300 ms produce exactly one callback.
  - [ ] An invalid remote config never replaces a valid one.
  - [ ] No live Meta pages are fetched anywhere.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T06: Add Shadow DOM mounting and overlay UI components
- **Branch:** `mvp/p3-t06-overlay-ui`
- **Depends on:** T01
- **Plan refs:** Hourglass-Plan.md L100, L443–454 (React + Shadow DOM so Meta's CSS can't break the badges), L221–228 (Ad Age chips and CTA)
- **Files:**
  - `apps/extension/lib/mount.ts`, `apps/extension/lib/mount.test.ts` (new)
  - `apps/extension/components/status-badge.tsx`, `apps/extension/components/status-badge.test.tsx` (new)
  - `apps/extension/components/duplicate-warning.tsx`, `apps/extension/components/duplicate-warning.test.tsx` (new)
  - `apps/extension/components/ad-age-chip.tsx`, `apps/extension/components/ad-age-cta.tsx`, `apps/extension/components/ad-age.test.tsx` (new)
  - `apps/extension/components/styles.css` (new, plain CSS scoped to the shadow root)
  - `apps/extension/lib/status-labels.ts`, `apps/extension/lib/status-labels.test.ts` (new)
- **Do:**
  - `mount.ts`: `mountIsland(anchor: Element, node: ReactNode, { position: "before" | "after" | "append" })` creates (or reuses) an `hg-root` custom-element host next to the anchor, attaches an open shadow root, injects the stylesheet, renders with `createRoot`, and returns `{ update(node), unmount() }`. Reusing the same anchor must not create a second host (mark the anchor with `data-hg-mounted`).
  - `status-labels.ts`: map every `AdRightsStatus` to `{ label, tone }` (`ok` "Rights OK" green, `expiring` "Expiring" amber, `expired` "Expired" red, `expired_running` "Expired, still running" red, `unknown` "No end date" grey, `unlinked` "Not linked" grey). Exhaustive switch.
  - `StatusBadge`: props `{ entry: AdStatusEntry }` (define a local prop type `{ status: AdRightsStatus; endDate: string | null; adUrl: string }`); renders label, end date when present, links to `adUrl` in a new tab.
  - `DuplicateWarning`: props `{ status, endDate, onCancel, onContinue }`; modal dialog (`role="alertdialog"`) explaining rights are expired/expiring, with "Cancel" (default focus) and "Duplicate anyway". Escape cancels.
  - `AdAgeChip`: props `{ days: number; isPartnership: boolean }` -> "Running 123 days" plus a "Creator" tag when partnership.
  - `AdAgeCta`: props `{ count: number; href: string }` -> "{count} creator ads running more than 90 days. Track their rights with Hourglass →"; renders nothing when `count === 0`.
  - Tests with `@testing-library/react`: every status label; badge link has `target="_blank"` and `rel="noopener noreferrer"`; warning calls the right callback on each button and on Escape; mount twice on one anchor yields one host and the content lives inside the shadow root.
- **Acceptance criteria:**
  - [ ] Components have no dependency on the page DOM beyond their props; all styles live inside the shadow root.
  - [ ] `status-labels.ts` handles every `AdRightsStatus` (typecheck enforces exhaustiveness).
  - [ ] All component tests pass under happy-dom.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T07: Show rights-status badges in Ad Library and Ads Manager
- **Branch:** `mvp/p3-t07-status-overlay`
- **Depends on:** T04, T05, T06
- **Plan refs:** Hourglass-Plan.md L100 (status badges on Ad Library and the Ads Manager ads table), L481–486
- **Files:**
  - `apps/extension/entrypoints/meta.content.tsx` (new)
  - `apps/extension/lib/overlay/status-overlay.ts`, `apps/extension/lib/overlay/status-overlay.test.ts` (new)
  - `apps/extension/lib/messages.ts` (add the `hg:get-selectors` handler helper only)
  - `apps/extension/entrypoints/background.ts` (add the `hg:get-selectors` handler using `loadSelectors`)
- **Do:**
  - `status-overlay.ts`: `createStatusOverlay({ root, cfg, page, getStatuses, mount })` with injected dependencies. `refresh()` scans the page (`scanAdLibrary` or `scanAdsManager`), requests all visible ad IDs in **one** `getStatuses` call, mounts a `StatusBadge` per tracked ad (next to the card's ID line or in the row's name cell), updates existing badges in place, and leaves untracked ads untouched. On `unauthenticated`, mount nothing and stop retrying until the next page change. Exposes `statusFor(adId)` for T09.
  - `meta.content.tsx`: `defineContentScript` with matches for the three Meta hosts from T01, `runAt: "document_idle"`. Get selectors via `hg:get-selectors`, detect the page, read settings and skip when `statusBadges` is false, create the overlay, call `refresh()` once, then `watch()` the ads container (`adsManager.root` or the Ad Library results container) and call `refresh()` on change. Re-run on settings change.
  - Background: handle `hg:get-selectors` by returning `loadSelectors()`.
  - Tests against the T05 fixtures with a fake `getStatuses`: one call per refresh with all IDs; badges appear inside `hg-root` shadow roots for tracked IDs only; a second refresh after new rows are appended requests only once and adds badges without duplicates; `unauthenticated` mounts nothing.
- **Acceptance criteria:**
  - [ ] Each refresh issues exactly one status request, regardless of ad count.
  - [ ] No duplicate badges after repeated refreshes.
  - [ ] With `statusBadges: false`, the content script mounts nothing.
  - [ ] `pnpm --filter @hourglass/extension build` succeeds and the manifest lists the content script.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test build --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T08: Add Ad Age mode to Ad Library pages
- **Branch:** `mvp/p3-t08-ad-age`
- **Depends on:** T05, T06
- **Plan refs:** Hourglass-Plan.md L221–228 (Ad Age: run time, creator/partnership flag, sort by age, own-brand CTA)
- **Files:**
  - `apps/extension/lib/ad-age/parse.ts`, `apps/extension/lib/ad-age/parse.test.ts` (new)
  - `apps/extension/lib/ad-age/summary.ts`, `apps/extension/lib/ad-age/summary.test.ts` (new)
  - `apps/extension/lib/ad-age/overlay.ts`, `apps/extension/lib/ad-age/overlay.test.ts` (new)
  - `apps/extension/components/ad-age-panel.tsx`, `apps/extension/components/ad-age-panel.test.tsx` (new)
  - `apps/extension/entrypoints/ad-age.content.tsx` (new)
- **Do:**
  - `parse.ts`: `parseStartedRunning(text: string): string | null` handles "Started running on 3 Jan 2026", "Started running on Jan 3, 2026" and returns ISO `YYYY-MM-DD`; `daysRunning(startIso, todayIso): number` (inclusive of today, never negative).
  - `summary.ts`: `summarizeAdAge(items, today)` -> `{ sorted: {adId, days, isPartnership}[] (oldest first), creatorOver90: number }`.
  - `ad-age-panel.tsx`: a floating panel listing ads oldest first ("Sort by age"), each row clickable to `scrollIntoView` the card (via callback prop), plus `AdAgeCta` at the top with `href = appUrl("/")` + `?utm_source=ad_age_extension`.
  - `overlay.ts`: `createAdAgeOverlay({ root, cfg, mount, today })`: scan with `scanAdLibrary`, mount an `AdAgeChip` per card with a parseable date, mount the panel once, update on refresh. Works signed out (no status endpoint call).
  - `ad-age.content.tsx`: matches `https://www.facebook.com/ads/library/*` only; runs when `settings.adAge` is true; uses `hg:get-selectors`, `watch()` on the results container, and reacts to settings changes.
  - Tests: date parsing (both formats, junk -> null, leap year), day counts, summary ordering and the >90-day creator count, overlay against the Ad Library fixture (chips mounted, card without a date skipped, CTA count), panel sorting and click callback.
- **Acceptance criteria:**
  - [ ] Every fixture card with a start date shows a "Running N days" chip; partnership cards show the Creator tag.
  - [ ] The CTA shows the correct count of partnership ads running more than 90 days and hides at 0.
  - [ ] Ad Age never calls the status endpoint or requires sign-in.
  - [ ] With `adAge: false`, nothing is mounted.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test build --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T09: Warn before duplicating an expired or expiring ad in Ads Manager
- **Branch:** `mvp/p3-t09-duplicate-guard`
- **Depends on:** T07
- **Plan refs:** Hourglass-Plan.md L100 (warning when someone duplicates an expired or expiring ad)
- **Files:**
  - `apps/extension/lib/overlay/duplicate-guard.ts`, `apps/extension/lib/overlay/duplicate-guard.test.ts` (new)
  - `apps/extension/entrypoints/meta.content.tsx` (wire the guard on Ads Manager pages only)
  - `apps/extension/test/fixtures/ads-manager.html` (only if a selected-row marker is missing)
- **Do:**
  - `duplicate-guard.ts`: `installDuplicateGuard({ root, cfg, statusFor, selectedAdIds, showWarning })` adds one **capture-phase** click listener on `document`. When the click target matches `cfg.adsManager.duplicateTrigger`, look up the selected rows' ad IDs (`selectedAdIds()` reads checked rows via `scanAdsManager`), and if any status is `expired`, `expired_running` or `expiring`, call `preventDefault()` + `stopImmediatePropagation()` and show `DuplicateWarning` via `mountIsland` on `document.body`. "Cancel" unmounts. "Duplicate anyway" unmounts, sets a one-shot bypass flag and re-dispatches `click()` on the original target so Meta's handler runs. Returns `uninstall()`.
  - Use the worst status among the selected ads for the warning text.
  - In `meta.content.tsx`, install the guard when the page is `adsManager` and `statusBadges` is on, passing the overlay's `statusFor`; uninstall on settings off.
  - Tests against the Ads Manager fixture: an `ok` row duplicates without interception (a spy on the button's own listener fires); an expired row is intercepted and the warning appears; "Cancel" leaves the spy uncalled; "Duplicate anyway" fires the spy exactly once; untracked rows are never intercepted.
- **Acceptance criteria:**
  - [ ] Duplicating an `expired`/`expired_running`/`expiring` ad shows the warning first; other statuses pass through untouched.
  - [ ] "Duplicate anyway" triggers Meta's original handler exactly once.
  - [ ] The guard adds a single listener and removes it on `uninstall()`.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test build --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`

---

### T10: Add the extension popup with sign-in state and mode toggles
- **Branch:** `mvp/p3-t10-popup`
- **Depends on:** T04
- **Plan refs:** Hourglass-Plan.md L100, L221–228 (free Ad Age mode vs. paid status overlay)
- **Files:**
  - `apps/extension/entrypoints/popup/index.html`, `apps/extension/entrypoints/popup/main.tsx`, `apps/extension/entrypoints/popup/app.tsx` (new)
  - `apps/extension/entrypoints/popup/popup.css` (new)
  - `apps/extension/components/popup-view.tsx`, `apps/extension/components/popup-view.test.tsx` (new)
  - `apps/extension/lib/connection.ts`, `apps/extension/lib/connection.test.ts` (new)
- **Do:**
  - `connection.ts`: `checkConnection(client: StatusClient)` calls `fetchStatuses([])` and returns `{ state: "signed_in", orgName } | { state: "signed_out" } | { state: "offline" }`. (Extend the client result type only if `orgName` isn't already exposed; if it isn't, read it from the raw response in a small helper here rather than editing T04 files.)
  - `PopupView` (presentational): props `{ connection, settings, onToggle(key, value), appUrl }`. Shows "Signed in to {orgName}" or a "Sign in to Hourglass" link to `appUrl + "/login"`, an "Open dashboard" link, and two toggles: "Rights badges (Hourglass account)" and "Ad Age (free)". The rights toggle is disabled with a hint when signed out.
  - `app.tsx`: wire `getSettings`/`setSettings` from `lib/settings.ts`, `createHttpStatusClient`, and `checkConnection`; links open in a new tab via `browser.tabs.create`.
  - Tests: connection states with a fake client; `PopupView` renders each state, toggles call `onToggle`, sign-in link points at `/login`.
- **Acceptance criteria:**
  - [ ] Popup builds and appears as `action.default_popup` in the built manifest.
  - [ ] Toggling a mode persists to `hg:settings` (covered via `fakeBrowser` in the app-level test or the settings test).
  - [ ] Signed-out users can still enable Ad Age.
- **Test commands:**
  - `pnpm install --frozen-lockfile`
  - `pnpm turbo run lint typecheck test build --filter=@hourglass/extension 2>&1 | tail -n 40`
  - `pnpm format:check 2>&1 | tail -n 20`
