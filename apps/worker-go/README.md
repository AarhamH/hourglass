# worker-go

Background worker for Hourglass. It consumes pgmq queues (capture, hashing, extraction) and writes results back to Supabase.

## Run

```
go run ./cmd/worker
```

## Test

```
go vet ./... && go test -race ./...
```

## Configuration

All settings are `WORKER_*` env vars. See the `# Go worker` section of `.env.example` for the full list and defaults.
