import type { Session } from "@/lib/session";

/** Queues a contract for the worker to extract. Throws if the RPC fails. */
export async function enqueueExtraction(supabase: Session["supabase"], contractId: string): Promise<void> {
  const { error } = await supabase.rpc("enqueue_contract_extraction", { p_contract_id: contractId });
  if (error) throw new Error(`Failed to enqueue extraction: ${error.message}`);
}
