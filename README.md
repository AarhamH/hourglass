# hourglass
## Run locally

Requires Node 22+, pnpm 10 and Docker (running).

```bash
pnpm install
pnpm dev              # starts Supabase in Docker, applies migrations, runs the web app
pnpm dev --functions  # also serves the Supabase Edge Functions
pnpm dev:stop         # stops the Supabase containers
```

- App: http://127.0.0.1:3000
- Magic-link emails: http://127.0.0.1:54324
- Supabase Studio: http://127.0.0.1:54323

Supabase URL and keys are read from the running stack, so `apps/web/.env.local` is optional.
Contract extraction uses fixture data unless you set `EXTRACTOR=anthropic` and the Anthropic keys there.
