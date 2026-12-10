import { expect, test } from "vitest";
import { CORE_PLACEHOLDER } from "./index.ts";

test("exports placeholder", () => {
  expect(CORE_PLACEHOLDER).toBe("hourglass-core");
});
