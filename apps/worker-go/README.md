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

## Deploy (home server)

Build with `make build` (static linux/amd64 binary at `bin/worker`). `make install` copies the binary and unit and runs `systemctl daemon-reload`; run it on the server only, never in CI.

1. Create the service user and directories:
   ```
   sudo useradd --system --home /var/lib/hourglass --shell /usr/sbin/nologin hourglass
   sudo install -d -o hourglass -g hourglass /var/lib/hourglass
   sudo install -d /etc/hourglass /opt/hourglass/bin
   ```
2. Set the `hourglass_worker` DB role password out of band. The operator runs this in the Supabase SQL editor; never commit the password:
   ```
   alter role hourglass_worker with login password '...';
   ```
3. Install runtime dependencies: `sudo apt install ffmpeg chromium`.
4. Configure: `sudo install -m 600 -o hourglass -g hourglass deploy/worker.env.example /etc/hourglass/worker.env`, then edit the values.
5. Install and enable: `sudo make install && sudo systemctl enable --now hourglass-worker`.
6. Monitoring: point uptime-kuma at `http://127.0.0.1:8081/healthz`.

### Hardening checklist

- [ ] SSH keys only; `PasswordAuthentication no`, `PermitRootLogin no`
- [ ] `ufw default deny incoming` (the tunnel and Tailscale need no inbound ports)
- [ ] `unattended-upgrades` and `fail2ban` enabled
- [ ] The worker runs as a dedicated non-root user with a separate Supabase role/key that has only the permissions it needs
- [ ] Secrets in `/etc/hourglass/worker.env` (chmod 600), never in git
- [ ] UPS for short power cuts
