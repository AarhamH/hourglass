import { metaSelectorsSchema } from "@hourglass/schema";
import { describe, expect, test } from "vitest";
import { GET } from "./route";

describe("GET /extension/selectors.json", () => {
  test("returns the default config with cache header", async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
    expect(metaSelectorsSchema.safeParse(await res.json()).success).toBe(true);
  });
});
