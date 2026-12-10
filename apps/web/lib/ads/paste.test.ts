import { describe, expect, it } from "vitest";
import { MAX_PASTE_ROWS, parseAdPaste } from "./paste";

describe("parseAdPaste", () => {
  it("parses a full line and normalizes the handle", () => {
    expect(parseAdPaste("123456789, 987654321, @Jane.Doe, Summer hook")).toEqual({
      rows: [{ adId: "123456789", creativeId: "987654321", partnershipHandle: "jane.doe", name: "Summer hook" }],
      errors: [],
    });
  });

  it("accepts tabs and ad-only lines, skipping blanks", () => {
    const { rows, errors } = parseAdPaste("12345\t67890\t@a\tName\r\n\r\n11111\n");
    expect(errors).toEqual([]);
    expect(rows).toEqual([
      { adId: "12345", creativeId: "67890", partnershipHandle: "a", name: "Name" },
      { adId: "11111", creativeId: null, partnershipHandle: null, name: null },
    ]);
  });

  it("keeps commas inside the name", () => {
    expect(parseAdPaste("12345,,,Hook, v2").rows[0]?.name).toBe("Hook, v2");
  });

  it("reports bad lines by line number and keeps good ones", () => {
    const { rows, errors } = parseAdPaste("12345\nabc\n\n12345, x1\n67890, , !!bad!!\n99999");
    expect(rows.map((r) => r.adId)).toEqual(["12345", "99999"]);
    expect(errors.map((e) => e.line)).toEqual([2, 4, 5]);
  });

  it("enforces ID length", () => {
    expect(parseAdPaste("1234").errors).toHaveLength(1);
    expect(parseAdPaste("1".repeat(26)).errors).toHaveLength(1);
    expect(parseAdPaste("1".repeat(25)).rows).toHaveLength(1);
  });

  it("dedupes by ad_id, first wins", () => {
    const { rows } = parseAdPaste("12345,,a\n12345,,b");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.partnershipHandle).toBe("a");
  });

  it("caps at 200 rows", () => {
    const text = Array.from({ length: 205 }, (_, i) => String(10000 + i)).join("\n");
    const { rows, errors } = parseAdPaste(text);
    expect(rows).toHaveLength(MAX_PASTE_ROWS);
    expect(errors).toHaveLength(1);
  });
});
