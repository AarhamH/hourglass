import { type BillingEvent, getBillingGateway } from "@/lib/billing";
import { applyBillingEvent, supabaseSubscriptionStore } from "@/lib/billing/webhook";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  let event: BillingEvent;
  try {
    event = getBillingGateway().parseWebhook(body, signature);
  } catch {
    return new Response("Invalid webhook", { status: 400 });
  }

  await applyBillingEvent(supabaseSubscriptionStore(createAdminClient()), event);
  return new Response(null, { status: 200 });
}
