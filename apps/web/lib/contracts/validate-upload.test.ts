import { describe, expect, it } from "vitest";
import { MAX_CONTRACT_BYTES, validateContractFile } from "./validate-upload";

const enc = new TextEncoder();
const base = { name: "a.pdf", type: "application/pdf", size: 100, firstBytes: enc.encode("%PDF-1.7 rest") };

describe("validateContractFile", () => {
  it("accepts a PDF", () => expect(validateContractFile(base)).toEqual({ ok: true }));
  it("accepts exactly 20 MB", () =>
    expect(validateContractFile({ ...base, size: MAX_CONTRACT_BYTES }).ok).toBe(true));
  it("rejects wrong MIME", () =>
    expect(validateContractFile({ ...base, type: "image/png" }).ok).toBe(false));
  it("rejects wrong magic bytes", () =>
    expect(validateContractFile({ ...base, firstBytes: enc.encode("GIF89a") }).ok).toBe(false));
  it("rejects empty file", () => expect(validateContractFile({ ...base, size: 0 }).ok).toBe(false));
  it("rejects >20 MB", () =>
    expect(validateContractFile({ ...base, size: MAX_CONTRACT_BYTES + 1 }).ok).toBe(false));
});
