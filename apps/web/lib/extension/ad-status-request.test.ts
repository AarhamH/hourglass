import { describe, expect, it } from "vitest";
import { parseAdStatusRequest } from "./ad-status-request";

describe("parseAdStatusRequest", () => {
  it("accepts valid ids and dedupes", () => {
    expect(parseAdStatusRequest({ adIds: ["1", "2", "1"] })).toEqual({ ok: true, adIds: ["1", "2"] });
  });
  it("accepts an empty list", () => {
    expect(parseAdStatusRequest({ adIds: [] })).toEqual({ ok: true, adIds: [] });
  });
  it("rejects more than 200 ids", () => {
    const adIds = Array.from({ length: 201 }, (_, i) => String(i));
    expect(parseAdStatusRequest({ adIds })).toEqual({ ok: false });
  });
  it("rejects non-numeric ids and bad shapes", () => {
    expect(parseAdStatusRequest({ adIds: ["12a"] })).toEqual({ ok: false });
    expect(parseAdStatusRequest({ adIds: ["1".repeat(31)] })).toEqual({ ok: false });
    expect(parseAdStatusRequest(null)).toEqual({ ok: false });
  });
});
