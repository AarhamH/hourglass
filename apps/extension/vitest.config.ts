import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing";

export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    environment: "happy-dom",
    include: ["**/*.test.ts?(x)"],
    exclude: ["**/node_modules/**", "**/.wxt/**", "**/.output/**"],
  },
});
