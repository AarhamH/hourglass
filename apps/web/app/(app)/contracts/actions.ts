"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { checkAssetLimit, countOrgAssets } from "@/lib/billing/limits";
import { persistExtraction, supabaseExtractionDb } from "@/lib/contracts/persist-extraction";
import { loadOrgPlan } from "@/lib/data/plan";
import { CONTRACT_FILE_FIELD, validateContractFile } from "@/lib/contracts/validate-upload";
import { enqueueExtraction, extractionMode, getExtractor } from "@/lib/extraction";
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

  if (extractionMode() === "queue") {
    // Known limitation: the limit is only pre-checked, so one contract can overflow the plan.
    const session = { supabase, orgId };
    const { plan } = await loadOrgPlan(session);
    const limit = checkAssetLimit({ plan, currentCount: await countOrgAssets(session), adding: 1 });
    if (!limit.ok) {
      await supabase.from("contracts").delete().eq("id", contractId);
      await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
      fail(limit.message);
    }
    try {
      await enqueueExtraction(supabase, contractId);
    } catch {
      await supabase.from("contracts").update({ extraction_status: "failed" }).eq("id", contractId);
      fail("Term extraction failed. The file was saved.");
    }
    redirect(routes.contractReview(contractId));
  }

  let limitMessage: string | null = null;
  try {
    const extraction = await getExtractor().extract({ pdf: bytes, fileName: file.name });
    const session = { supabase, orgId };
    const { plan } = await loadOrgPlan(session);
    const adding = new Set(extraction.assets.map((a) => a.name)).size;
    const limit = checkAssetLimit({ plan, currentCount: await countOrgAssets(session), adding });
    if (limit.ok) {
      await persistExtraction(supabaseExtractionDb(supabase), { orgId, contractId, extraction });
    } else {
      limitMessage = limit.message;
    }
  } catch {
    await supabase.from("contracts").update({ extraction_status: "failed" }).eq("id", contractId);
    fail("Term extraction failed. The file was saved.");
  }
  if (limitMessage) {
    await supabase.from("contracts").delete().eq("id", contractId);
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
    fail(limitMessage);
  }
  redirect(routes.contractReview(contractId));
}
