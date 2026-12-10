import js from "@eslint/js";
import tseslint from "typescript-eslint";
import nextVitals from "eslint-config-next/core-web-vitals";

export default [
  {
    ignores: [
      "**/.next/**",
      "**/node_modules/**",
      "**/generated/**",
      "**/next-env.d.ts",
      "apps/web/components/ui/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...nextVitals.map((c) => ({ ...c, files: ["apps/web/**/*.{js,jsx,ts,tsx}"] })),
  {
    files: ["apps/web/**/*.{js,jsx,ts,tsx}"],
    settings: { next: { rootDir: "apps/web" } },
  },
];
