// Monorepo lint config. Every package runs `eslint .` against this file.
//
// Layers (apps/web), enforced by `no-restricted-imports` below:
//   app/                 routes: load data, call a screen component, define server actions
//   components/screens   one component per page; composes feature and common components
//   components/<feature> feature components (dashboard, contracts, auth, brand)
//   components/common    app-level base components (PageHeader, EmptyState, Pill, ...)
//   components/ui        vendored shadcn primitives (not linted, edit via the shadcn CLI)
//   lib/                 framework-free logic, data access and config; never imports UI
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import nextVitals from "eslint-config-next/core-web-vitals";

const WEB = "apps/web";
const TS_SOURCES = [
  `${WEB}/**/*.{ts,tsx}`,
  "apps/extension/**/*.{ts,tsx}",
  "packages/*/src/**/*.ts",
  "packages/*/scripts/**/*.ts",
  "supabase/functions/send-expiry-alerts/**/*.{ts,tsx}",
];

/** Patterns every restricted-imports block shares, so later blocks don't drop them. */
const NO_DEEP_RELATIVE = {
  group: ["../../*"],
  message: "Use the `@/` alias instead of deep relative imports.",
};
const NO_APP_IMPORTS = {
  group: ["@/app/*"],
  message: "Only routes import from app/. Pass server actions to components as props.",
};
const NO_UI_IMPORTS = {
  group: ["@/components/*", "react-dom", "next/link", "next/navigation"],
  message: "lib/ is framework-free logic. Move UI code into components/.",
};
export default tseslint.config(
  {
    ignores: [
      "**/.next/**",
      "**/node_modules/**",
      "**/generated/**",
      "**/next-env.d.ts",
      "**/dist/**",
      "**/.wxt/**",
      "**/.output/**",
      `${WEB}/components/ui/**`,
      `${WEB}/lib/db/database.types.ts`,
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...nextVitals.map((c) => ({ ...c, files: [`${WEB}/**/*.{js,jsx,ts,tsx}`] })),
  {
    files: [`${WEB}/**/*.{js,jsx,ts,tsx}`],
    settings: { next: { rootDir: `${import.meta.dirname}/${WEB}` } },
  },

  // ---- Type-aware rules for all TypeScript sources ----
  {
    files: TS_SOURCES,
    // Deno entrypoint with URL imports; it sits outside every tsconfig.
    ignores: ["supabase/functions/send-expiry-alerts/index.ts"],
    extends: [...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      eqeqeq: ["error", "always"],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "prefer-const": "error",
      "object-shorthand": "error",

      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/consistent-type-exports": "error",
      "@typescript-eslint/no-import-type-side-effects": "error",
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      // Conflicts with no-non-null-assertion; narrow with guards instead of either form.
      "@typescript-eslint/non-nullable-type-assertion-style": "off",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      // Server actions are async functions passed to `action`; React handles the promise.
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      "@typescript-eslint/prefer-nullish-coalescing": ["error", { ignorePrimitives: { string: true } }],
    },
  },

  // ---- Explicit return types for exported library code ----
  {
    files: [`${WEB}/lib/**/*.ts`, "apps/extension/lib/**/*.ts", "packages/*/src/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "@typescript-eslint/explicit-module-boundary-types": "error",
    },
  },

  // ---- Config access goes through lib/env ----
  {
    files: [`${WEB}/**/*.{ts,tsx}`],
    ignores: [`${WEB}/lib/env/**`, "**/*.test.ts", "**/*.test.tsx", `${WEB}/*.config.ts`],
    rules: {
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "Read config through `@/lib/env/server` or `@/lib/env/public`, which validate it.",
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "TSAsExpression > TSTypeReference:matches([typeName.name='CSSProperties'], [typeName.right.name='CSSProperties'])",
          message:
            "CSS custom properties are typed (types/react-css-vars.d.ts). Drop the cast; use `stagger(i)` for `--i`.",
        },
      ],
    },
  },

  // ---- Architecture boundaries (apps/web) ----
  {
    files: [`${WEB}/app/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": ["error", { patterns: [NO_DEEP_RELATIVE] }],
    },
  },
  {
    files: [`${WEB}/components/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": ["error", { patterns: [NO_DEEP_RELATIVE, NO_APP_IMPORTS] }],
    },
  },
  {
    files: [`${WEB}/components/common/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            NO_DEEP_RELATIVE,
            NO_APP_IMPORTS,
            {
              group: [
                "@/components/*",
                "!@/components/ui",
                "!@/components/ui/*",
                "!@/components/common",
                "!@/components/common/*",
                "!@/components/brand",
                "!@/components/brand/*",
              ],
              message: "Base components may only depend on ui/, brand/ and other common/ components.",
            },
            {
              group: ["@/lib/data/*", "@/lib/session", "@/lib/supabase/*"],
              message: "Base components take data via props.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [`${WEB}/lib/**/*.ts`],
    rules: {
      "no-restricted-imports": ["error", { patterns: [NO_DEEP_RELATIVE, NO_APP_IMPORTS, NO_UI_IMPORTS] }],
    },
  },

  // ---- Tests and test helpers may use non-null assertions and loose fixtures ----
  {
    files: ["**/*.test.ts", "**/*.test.tsx", `${WEB}/test/**/*.ts`],
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/unbound-method": "off",
      // Tests assert at runtime what the types already promise.
      "@typescript-eslint/no-unnecessary-condition": "off",
    },
  },

  // JS config files are not part of any tsconfig.
  { files: ["**/*.{js,mjs,cjs}"], extends: [tseslint.configs.disableTypeChecked] },
);
