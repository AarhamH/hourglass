#!/usr/bin/env node
// Local dev runner: starts the Supabase stack (Docker), applies pending
// migrations, then runs the web dev server wired to the local stack.
//
//   pnpm dev               web app + Supabase
//   pnpm dev --functions   also serve Supabase Edge Functions
//   pnpm dev:stop          stop the Supabase containers
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const withFunctions = process.argv.includes("--functions");
const DEFAULT_APP_URL = "http://127.0.0.1:3000"; // matches site_url in supabase/config.toml

function fail(message) {
  console.error(`\n[dev] ${message}\n`);
  process.exit(1);
}

function run(cmd, args, { quiet = false } = {}) {
  return spawnSync(cmd, args, {
    cwd: root,
    stdio: quiet ? "pipe" : "inherit",
    encoding: "utf8",
  });
}

const supabase = (args, opts) => run("pnpm", ["exec", "supabase", ...args], opts);

// 1. Docker must be installed and running.
const docker = run("docker", ["info"], { quiet: true });
if (docker.error || docker.status !== 0) {
  fail(
    docker.error
      ? "Docker is not installed. Install Docker Engine or Docker Desktop, then rerun `pnpm dev`."
      : "Docker is installed but not running (or your user can't reach it). Start Docker, then rerun `pnpm dev`.",
  );
}

// 2. Start Supabase if it isn't already running.
if (supabase(["status"], { quiet: true }).status !== 0) {
  console.log("[dev] Starting Supabase (the first run pulls Docker images and can take a few minutes)...");
  if (supabase(["start"]).status !== 0) fail("`supabase start` failed. See the output above.");
}

// 3. Apply any migrations added since the stack was created.
if (supabase(["migration", "up", "--local"]).status !== 0) {
  fail(
    "Applying migrations failed. See the output above, or run `pnpm exec supabase db reset` to rebuild the local DB.",
  );
}

// 4. Read the local URL and keys straight from the running stack.
const status = supabase(
  [
    "status",
    "-o",
    "env",
    "--override-name",
    "api.url=NEXT_PUBLIC_SUPABASE_URL",
    "--override-name",
    "auth.anon_key=NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "--override-name",
    "auth.service_role_key=SUPABASE_SERVICE_ROLE_KEY",
  ],
  { quiet: true },
);
if (status.status !== 0) fail(`Could not read Supabase status:\n${status.stderr}`);

const supabaseEnv = {};
for (const line of status.stdout.split("\n")) {
  const match = line.match(/^([A-Z0-9_]+)="?(.*?)"?$/);
  if (match) supabaseEnv[match[1]] = match[2];
}
for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) {
  if (!supabaseEnv[key]) fail(`Supabase status did not report ${key}.`);
}

// Values injected here take precedence over apps/web/.env.local, so only
// default the app URL when the developer hasn't set one there.
const envLocal = join(root, "apps/web/.env.local");
const hasAppUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  (existsSync(envLocal) && /^\s*NEXT_PUBLIC_APP_URL\s*=/m.test(readFileSync(envLocal, "utf8")));

const webEnv = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: supabaseEnv.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: supabaseEnv.SUPABASE_SERVICE_ROLE_KEY,
  HOURGLASS_DEV_AUTH: process.env.HOURGLASS_DEV_AUTH ?? "1",
  ...(hasAppUrl ? {} : { NEXT_PUBLIC_APP_URL: DEFAULT_APP_URL }),
};

// 5. Run the long-lived processes and stop them together.
const children = [];
function start(name, cmd, args, env = process.env) {
  const child = spawn(cmd, args, { cwd: root, stdio: "inherit", env });
  child.on("exit", (code) => {
    console.log(`[dev] ${name} exited${code ? ` with code ${code}` : ""}.`);
    shutdown(code ?? 0);
  });
  children.push(child);
}

let stopping = false;
function shutdown(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (child.exitCode === null) child.kill("SIGINT");
  console.log("[dev] Supabase is still running in Docker. Stop it with `pnpm dev:stop`.");
  process.exitCode = code;
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

if (withFunctions) {
  const fnEnv = join(root, "supabase/functions/.env");
  start("functions", "pnpm", [
    "exec",
    "supabase",
    "functions",
    "serve",
    ...(existsSync(fnEnv) ? ["--env-file", fnEnv] : []),
  ]);
}

console.log(`
[dev] Supabase is up.
      App:      ${webEnv.NEXT_PUBLIC_APP_URL ?? DEFAULT_APP_URL}
      Login:    dev mode on, use "Continue as dev user" (dev@hourglass.local)
      Studio:   http://127.0.0.1:54323
`);
start("web", "pnpm", ["--filter", "@hourglass/web", "dev", "--hostname", "127.0.0.1"], webEnv);
