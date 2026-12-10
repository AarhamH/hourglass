"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/auth/current-org";
import { getExtractor } from "@/lib/extraction";
import { validateContractFile } from "@/lib/contracts/validate-upload";
import { persistExtraction, supabaseExtractionDb } from "@/lib/contracts/persist-extraction";

function fail(message: string): never {
  redirect(`/contracts?error=${encodeURIComponent(message)}`);
}

export async function uploadContract(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { userId, orgId } = await getCurrentOrg(supabase);

  const file = formData.get("file");
  if (!(file instanceof File)) return fail("No file provided.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateContractFile({
    name: file.name,
    type: file.type,
    size: file.size,
    firstBytes: bytes.slice(0, 8),
  });
  if (!check.ok) return fail(check.error);

  const contractId = randomUUID();
  const storagePath = `${orgId}/${contractId}.pdf`;
  const { error: upErr } = await supabase.storage
    .from("contracts")
    .upload(storagePath, bytes, { contentType: "application/pdf", upsert: false });
  if (upErr) return fail("Upload failed.");

  const { error: insErr } = await supabase.from("contracts").insert({
    id: contractId,
    org_id: orgId,
    file_name: file.name,
    storage_path: storagePath,
    extraction_status: "pending",
    uploaded_by: userId,
  });
  if (insErr) {
    await supabase.storage.from("contracts").remove([storagePath]);
    return fail("Could not save contract.");
  }

  try {
    const extraction = await getExtractor().extract({ pdf: bytes, fileName: file.name });
    await persistExtraction(supabaseExtractionDb(supabase), { orgId, contractId, extraction });
  } catch {
    await supabase.from("contracts").update({ extraction_status: "failed" }).eq("id", contractId);
    return fail("Term extraction failed. The file was saved.");
  }
  redirect(`/contracts/${contractId}/review`);
}
