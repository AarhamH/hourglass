import { describe, expect, it } from "vitest";
import { formCheckbox, formFile, formList, formOptionalText, formText } from "./forms";

function form(entries: Record<string, string | File>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
}

describe("form readers", () => {
  const file = new File(["x"], "a.pdf");
  const f = form({ name: "  Ada ", blank: "  ", channels: "meta, , tiktok ,", box: "on", upload: file });

  it("reads trimmed text and ignores files", () => {
    expect(formText(f, "name")).toBe("Ada");
    expect(formText(f, "missing")).toBe("");
    expect(formText(f, "upload")).toBe("");
  });

  it("maps blank text to null", () => {
    expect(formOptionalText(f, "blank")).toBeNull();
    expect(formOptionalText(f, "missing")).toBeNull();
    expect(formOptionalText(f, "name")).toBe("Ada");
  });

  it("reads checkboxes, lists and files", () => {
    expect(formCheckbox(f, "box")).toBe(true);
    expect(formCheckbox(f, "missing")).toBe(false);
    expect(formList(f, "channels")).toEqual(["meta", "tiktok"]);
    expect(formFile(f, "upload")).toBe(file);
    expect(formFile(f, "name")).toBeNull();
  });
});
