# Hourglass

A tool that tracks creator-ad usage rights. The product and tech plan is in `Hourglass-Plan.md`, which is 36 KB, so read only the line ranges you need. The build phases are in `.claude/skills/build-mvp/phases.md`.

## Stack (Hourglass-Plan.md §10)
- pnpm workspaces + Turborepo: `apps/web` (Next.js App Router, Tailwind, shadcn/ui), `apps/extension` (WXT MV3), `packages/core` (rights-status logic), `packages/schema` (JSON Schemas → Zod)
- `supabase/`: SQL migrations are the single source of truth. Every table has `org_id` and an RLS policy.
- `apps/worker-go`: Go worker (phase 4 only)
- Tests: Vitest (TS), `go test`, Playwright (e2e)

## Commands
Run from the repo root. These exist once the scaffold task has landed:
- `pnpm install --frozen-lockfile`
- `pnpm turbo run lint typecheck test`. Use quiet output and show failures only, e.g. `... 2>&1 | tail -n 40`
- `pnpm turbo run build`

## Rules
- **No AI attribution anywhere.** No `Co-Authored-By` trailers, and no "Generated with Claude Code" or similar text in commits, PR titles, PR bodies or code comments. Commits use the local git identity. Never change `git config user.*`.
- One PR per task, branched from `origin/main`, named `mvp/p<phase>-<task-id>-<slug>`.
- Commit no secrets. Add new env vars to `.env.example` with placeholder values.
- Tests must not call live external APIs (Claude, Meta, Resend, Stripe, Slack). Use fixtures or mocks behind an interface.
- No face recognition or biometrics. Match assets by handles, IDs and perceptual hashes only.
- Keep changes inside the files listed for your task.
