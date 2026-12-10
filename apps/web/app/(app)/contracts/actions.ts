"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { persistExtraction, supabaseExtractionDb } from "@/lib/contracts/persist-extraction";
import { CONTRACT_FILE_FIELD, validateContractFile } from "@/lib/contracts/validate-upload";
import { getExtractor } from "@/lib/extraction";
import { formFile } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { getSession } from "@/lib/session";

const STORAGE_BUCKET = "contracts";

function fail(message: string): never {
  redirect(routes.contractsWithError(message));
}

export async function uploadContract(formData: FormData): Promise<void> {
  const { supabase, userId, orgId } = await getSession();

  const file = formFile(formData, CONTRACT_FILE_FIELD);
  if (!file) fail("No file provided.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateContractFile({
    name: file.name,
    type: file.type,
    size: file.size,
    firstBytes: bytes.slice(0, 8),
  });
  if (!check.ok) fail(check.error);

  const contractId = randomUUID();
  const storagePath = `${orgId}/${contractId}.pdf`;
  const { error: upErr } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, bytes, { contentType: "application/pdf", upsert: false });
  if (upErr) fail("Upload failed.");

  const { error: insErr } = await supabase.from("contracts").insert({
    id: contractId,
    org_id: orgId,
    file_name: file.name,
    storage_path: storagePath,
    extraction_status: "pending",
    uploaded_by: userId,
  });
  if (insErr) {
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
    fail("Could not save contract.");
  }

  try {
    const extraction = await getExtractor().extract({ pdf: bytes, fileName: file.name });
    await persistExtraction(supabaseExtractionDb(supabase), { orgId, contractId, extraction });
  } catch {
    await supabase.from("contracts").update({ extraction_status: "failed" }).eq("id", contractId);
    fail("Term extraction failed. The file was saved.");
  }
  redirect(routes.contractReview(contractId));
}
