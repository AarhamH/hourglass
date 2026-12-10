export const MAX_CONTRACT_BYTES = 20 * 1024 * 1024;

/** Form field the upload form sends the PDF in. */
export const CONTRACT_FILE_FIELD = "file";

export type ValidateResult = { ok: true } | { ok: false; error: string };

export function validateContractFile(file: {
  name: string;
  type: string;
  size: number;
  firstBytes: Uint8Array;
}): ValidateResult {
  if (file.type !== "application/pdf") return { ok: false, error: "File must be a PDF." };
  if (file.size < 1) return { ok: false, error: "File is empty." };
  if (file.size > MAX_CONTRACT_BYTES) return { ok: false, error: "File must be 20 MB or smaller." };
  const magic = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
  if (file.firstBytes.length < magic.length || !magic.every((b, i) => file.firstBytes[i] === b)) {
    return { ok: false, error: "File is not a valid PDF." };
  }
  return { ok: true };
}
