import { afterEach, describe, expect, it, vi } from "vitest";
import { isDevAuthEnabled } from "./dev-mode";

describe("isDevAuthEnabled", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is on when the flag is set outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("HOURGLASS_DEV_AUTH", "1");
    expect(isDevAuthEnabled()).toBe(true);
  });

  it("is off without the flag", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("HOURGLASS_DEV_AUTH", "");
    expect(isDevAuthEnabled()).toBe(false);
  });

  it("is always off in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HOURGLASS_DEV_AUTH", "1");
    expect(isDevAuthEnabled()).toBe(false);
  });
});
