import { describe, expect, it } from "vitest";
import { unwrap, unwrapMaybe } from "./result";

describe("unwrap", () => {
  it("returns data or throws a labelled error", () => {
    expect(unwrap({ data: [1], error: null }, "load")).toEqual([1]);
    expect(() => unwrap({ data: null, error: { message: "boom" } }, "load")).toThrow("load: boom");
    expect(() => unwrap({ data: null, error: null }, "load")).toThrow("load: no data returned");
  });

  it("allows a missing row for maybeSingle queries", () => {
    expect(unwrapMaybe({ data: null, error: null }, "load")).toBeNull();
    expect(() => unwrapMaybe({ data: null, error: { message: "boom" } }, "load")).toThrow("load: boom");
  });
});
