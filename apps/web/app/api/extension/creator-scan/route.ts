import { NextResponse } from "next/server";
import { type CurrentOrg, getCurrentOrg } from "@/lib/auth/current-org";
import { runCreatorScan } from "@/lib/data/creator-scan";
import { appUrl } from "@/lib/env/public";
import { parseCreatorScanRequest } from "@/lib/extension/creator-scan-request";
import { routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "no-store" };

/** The extension posts the ads it can see on an Ad Library page; we judge them against the ledger and save the scan. */
export async function POST(request: Request): Promise<NextResponse> {
  const supabase = await createClient();
  let org: CurrentOrg;
  try {
    org = await getCurrentOrg(supabase);
  } catch {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401, headers });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400, headers });
  }
  const parsed = parseCreatorScanRequest(body);
  if (!parsed.ok) return NextResponse.json({ error: "invalid_request" }, { status: 400, headers });
  const today = new Date().toISOString().slice(0, 10);
  const { id, summary } = await runCreatorScan({ ...org, supabase }, parsed.value, today);
  return NextResponse.json({ scanId: id, reportUrl: appUrl() + routes.creatorScan(id), summary }, { headers });
}
