import { describe, expect, it } from "vitest";
import { parseTermForm, TERM_FIELDS } from "./term-form";

describe("parseTermForm", () => {
  it("normalises blanks, lists and checkboxes", () => {
    const f = new FormData();
    f.set(TERM_FIELDS.termId, "t1");
    f.set(TERM_FIELDS.contractId, "c1");
    f.set(TERM_FIELDS.usageType, "paid");
    f.set(TERM_FIELDS.channels, "meta, tiktok,");
    f.set(TERM_FIELDS.startDate, "2026-01-01");
    f.set(TERM_FIELDS.endDate, "");
    f.set(TERM_FIELDS.exclusivity, "on");
    f.set(TERM_FIELDS.feeBasis, "  ");
    f.set(TERM_FIELDS.assetId, "");

    expect(parseTermForm(f)).toEqual({
      termId: "t1",
      contractId: "c1",
      edits: {
        usage_type: "paid",
        channels: ["meta", "tiktok"],
        start_date: "2026-01-01",
        end_date: null,
        exclusivity: true,
        exclusivity_scope: null,
        fee_basis: null,
        asset_id: null,
      },
    });
  });
});
