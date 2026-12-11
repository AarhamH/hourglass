import { NextResponse } from "next/server";
import { type CurrentOrg, getCurrentOrg } from "@/lib/auth/current-org";
import { loadExtensionStatuses } from "@/lib/data/extension-status";
import { parseAdStatusRequest } from "@/lib/extension/ad-status-request";
import { createClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "no-store" };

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
  const parsed = parseAdStatusRequest(body);
  if (!parsed.ok) return NextResponse.json({ error: "invalid_request" }, { status: 400, headers });
  const today = new Date().toISOString().slice(0, 10);
  const statuses = await loadExtensionStatuses({ ...org, supabase }, parsed.adIds, today);
  return NextResponse.json({ orgName: org.orgName, statuses }, { headers });
}
