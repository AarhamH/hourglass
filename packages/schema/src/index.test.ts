import { expect, test } from "vitest";
import { SCHEMA_PLACEHOLDER } from "./index.ts";

test("exports placeholder", () => {
  expect(SCHEMA_PLACEHOLDER).toBe("hourglass-schema");
});
