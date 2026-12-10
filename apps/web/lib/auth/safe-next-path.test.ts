import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-next-path";

describe("safeNextPath", () => {
  it("accepts relative paths", () => {
    expect(safeNextPath("/contracts")).toBe("/contracts");
    expect(safeNextPath("/contracts?a=1")).toBe("/contracts?a=1");
  });
  it.each(["//evil.com", "https://evil.com", "/\\evil", "", null, undefined, "evil"])(
    "rejects %s",
    (v) => {
      expect(safeNextPath(v)).toBeNull();
    },
  );
});
