import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeSupabase } from "@/test/fake-supabase";

let db: FakeSupabase;
const extract = vi.fn();
const persistExtraction = vi.fn();
const rpc = vi.fn();
const enqueue = vi.fn();
let mode: "inline" | "queue" = "inline";

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/lib/session", () => ({
  getSession: async () => ({ supabase: db, orgId: "o1", userId: "u1", orgName: null, email: "a@b.c" }),
}));
vi.mock("@/lib/extraction", () => ({
  getExtractor: () => ({ extract }),
  extractionMode: () => mode,
  enqueueExtraction: (...args: unknown[]) => enqueue(...args),
}));
vi.mock("@/lib/contracts/persist-extraction", () => ({
  persistExtraction: (...args: unknown[]) => persistExtraction(...args),
  supabaseExtractionDb: () => ({}),
}));

import { enqueueExtraction as realEnqueue } from "@/lib/extraction/queue";
import { uploadContract } from "./actions";

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
function form(file?: File): FormData {
  const f = new FormData();
  if (file) f.set("file", file);
  return f;
}
const pdfFile = () => new File([PDF], "deal.pdf", { type: "application/pdf" });

describe("uploadContract", () => {
  beforeEach(() => {
    db = fakeSupabase({
      contracts: [
        { data: null, error: null },
        { data: null, error: null },
      ],
      subscriptions: [{ data: null, error: null }],
      assets: [{ data: null, error: null, count: 0 }],
    });
    extract.mockReset().mockResolvedValue({ assets: [{ name: "a" }] });
    persistExtraction.mockReset().mockResolvedValue(undefined);
    mode = "inline";
    rpc.mockReset().mockResolvedValue({ error: null });
    enqueue.mockReset().mockImplementation((c: { rpc: typeof rpc }, id: string) => realEnqueue(c as never, id));
    Object.assign(db, { rpc });
  });

  it("redirects back with an error when no file is sent", async () => {
    await expect(uploadContract(form())).rejects.toThrow("REDIRECT /contracts?error=No%20file%20provided.");
  });

  it("rejects files that are not PDFs before touching storage", async () => {
    const txt = new File(["hello"], "a.txt", { type: "text/plain" });
    await expect(uploadContract(form(txt))).rejects.toThrow(/REDIRECT \/contracts\?error=File%20must%20be%20a%20PDF/);
    expect(db.calls).toHaveLength(0);
  });

  it("stores, extracts and redirects to the review page", async () => {
    await expect(uploadContract(form(pdfFile()))).rejects.toThrow(/REDIRECT \/contracts\/[0-9a-f-]{36}\/review/);
    expect(persistExtraction).toHaveBeenCalledOnce();
    expect(db.calls[0]?.ops[0]?.[0]).toBe("insert");
  });

  it("marks the contract failed when extraction throws", async () => {
    extract.mockRejectedValue(new Error("model down"));
    await expect(uploadContract(form(pdfFile()))).rejects.toThrow(/Term%20extraction%20failed/);
    expect(db.calls[1]?.ops[0]).toEqual(["update", [{ extraction_status: "failed" }]]);
  });

  const withAssets = (count: number) => {
    db = fakeSupabase({
      contracts: [
        { data: null, error: null },
        { data: null, error: null },
      ],
      subscriptions: [{ data: null, error: null }],
      assets: [{ data: null, error: null, count }],
    });
    Object.assign(db, { rpc });
  };

  it("rejects and cleans up when new assets exceed the plan limit", async () => {
    withAssets(9);
    extract.mockResolvedValue({ assets: [{ name: "a" }, { name: "b" }, { name: "b" }] });
    const remove = vi.spyOn(db.storageApi, "remove");
    await expect(uploadContract(form(pdfFile()))).rejects.toThrow(/REDIRECT \/contracts\?error=Your%20Free%20plan/);
    expect(persistExtraction).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledOnce();
    expect(db.calls.some((c) => c.table === "contracts" && c.ops[0]?.[0] === "delete")).toBe(true);
  });

  it("allows an upload that lands exactly on the limit", async () => {
    withAssets(9);
    await expect(uploadContract(form(pdfFile()))).rejects.toThrow(/review/);
    expect(persistExtraction).toHaveBeenCalledOnce();
  });

  describe("queue mode", () => {
    beforeEach(() => {
      mode = "queue";
    });

    it("enqueues once, skips the extractor and redirects", async () => {
      await expect(uploadContract(form(pdfFile()))).rejects.toThrow(/REDIRECT \/contracts\/[0-9a-f-]{36}\/review/);
      expect(rpc).toHaveBeenCalledOnce();
      expect(rpc.mock.calls[0]?.[0]).toBe("enqueue_contract_extraction");
      expect(extract).not.toHaveBeenCalled();
      expect(persistExtraction).not.toHaveBeenCalled();
    });

    it("marks the contract failed when the RPC errors", async () => {
      rpc.mockResolvedValue({ error: { message: "boom" } });
      await expect(uploadContract(form(pdfFile()))).rejects.toThrow(/Term%20extraction%20failed/);
      expect(db.calls.some((c) => c.ops[0]?.[0] === "update")).toBe(true);
    });

    it("deletes the upload when the plan is full", async () => {
      withAssets(10);
      const remove = vi.spyOn(db.storageApi, "remove");
      await expect(uploadContract(form(pdfFile()))).rejects.toThrow(/REDIRECT \/contracts\?error=Your%20Free%20plan/);
      expect(rpc).not.toHaveBeenCalled();
      expect(remove).toHaveBeenCalledOnce();
      expect(db.calls.some((c) => c.table === "contracts" && c.ops[0]?.[0] === "delete")).toBe(true);
    });
  });
});
