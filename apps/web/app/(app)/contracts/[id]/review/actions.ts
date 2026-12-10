"use server";

import { revalidatePath } from "next/cache";
import { confirmTerm, supabaseConfirmDb } from "@/lib/contracts/confirm-terms";
import { parseTermForm, TERM_FIELDS } from "@/lib/contracts/term-form";
import { listUnconfirmedTerms } from "@/lib/data/contracts";
import { formText } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { getSession } from "@/lib/session";

export async function confirmTermAction(formData: FormData): Promise<void> {
  const { supabase, orgId, userId } = await getSession();
  const { termId, contractId, edits } = parseTermForm(formData);
  await confirmTerm(supabaseConfirmDb(supabase), { orgId, userId, termId, edits, now: new Date() });
  revalidatePath(routes.contractReview(contractId));
}

export async function confirmAllUnchangedAction(formData: FormData): Promise<void> {
  const session = await getSession();
  const { supabase, orgId, userId } = session;
  const contractId = formText(formData, TERM_FIELDS.contractId);
  const db = supabaseConfirmDb(supabase);
  for (const { id, ...edits } of await listUnconfirmedTerms(session, contractId)) {
    await confirmTerm(db, { orgId, userId, termId: id, edits, now: new Date() });
  }
  revalidatePath(routes.contractReview(contractId));
}
