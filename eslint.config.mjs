import { defineConfig, globalIgnores } from "eslint/config";
import eslint from "@eslint/js";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";

import app from "./lint/app-rules.mts";

const TESTS = ["**/*.test.{ts,tsx}", "tests/**", "e2e/**"];

const STRICT_TYPE_CHECKED = [
  "no-deprecated",
  "no-dynamic-delete",
  "no-extraneous-class",
  "no-invalid-void-type",
  "no-meaningless-void-operator",
  "no-misused-spread",
  "no-mixed-enums",
  "no-non-null-asserted-nullish-coalescing",
  "no-unnecessary-boolean-literal-compare",
  "no-unnecessary-template-expression",
  "no-unnecessary-type-arguments",
  "no-unnecessary-type-parameters",
  "no-useless-constructor",
  "prefer-literal-enum-member",
  "prefer-reduce-type-parameter",
  "prefer-return-this-type",
  "related-getter-setter-pairs",
  "unified-signatures",
  "use-unknown-in-catch-callback-variable",
];

const lines = (max) => ({ max, skipBlankLines: true, skipComments: true });

const [, interactionOptions] =
  jsxA11y.flatConfigs.recommended.rules["jsx-a11y/no-noninteractive-element-interactions"];

export default defineConfig([
  globalIgnores([".next/**", ".superpowers/**", "out/**", "build/**", "next-env.d.ts", "**/*.config.*"]),
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,mts,tsx}"],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommendedTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
    ],
    plugins: { app },
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      "@typescript-eslint/no-unnecessary-condition": ["error", { allowConstantLoopConditions: true }],
      "@typescript-eslint/no-non-null-assertion": "error",
      "import/consistent-type-specifier-style": ["error", "prefer-top-level"],
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: false, requireDefaultForNonUnion: true },
      ],
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      ...Object.fromEntries(STRICT_TYPE_CHECKED.map((rule) => [`@typescript-eslint/${rule}`, "error"])),
      "@typescript-eslint/return-await": ["error", "error-handling-correctness-only"],
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": true, "ts-ignore": true, "ts-nocheck": true, "ts-check": true },
      ],
      "no-empty": ["error", { allowEmptyCatch: true }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["../../**"], message: "Use the @/ alias instead of climbing folders." },
          ],
        },
      ],
      "app/no-comments": "error",
      "app/switch-on-discriminant": "error",
      "app/no-disable-directives": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "react-hooks/exhaustive-deps": "error" },
  },
  {
    files: ["**/*.{ts,mts,tsx}"],
    ignores: TESTS,
    plugins: { sonarjs },
    rules: {
      complexity: ["error", { max: 20 }],
      "sonarjs/cognitive-complexity": ["error", 15],
      "max-lines": ["error", lines(400)],
      "max-lines-per-function": ["error", lines(80)],
      "max-params": ["error", 3],
      "max-depth": ["error", 3],
      "no-nested-ternary": "error",
      "app/max-props": "error",
    },
  },
  {
    files: ["**/*.tsx"],
    ignores: TESTS,
    rules: { "max-lines-per-function": ["error", lines(150)] },
  },
  { files: TESTS, rules: { "max-lines": ["error", lines(800)] } },
  {
    files: ["src/**/*.tsx"],
    ignores: TESTS,
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      "jsx-a11y/no-autofocus": "off",
      "jsx-a11y/no-noninteractive-element-interactions": [
        "error",
        { ...interactionOptions, nav: ["onKeyDown"], aside: ["onKeyDown"] },
      ],
      "jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["tabpanel", "region", "separator"] }],
    },
  },
  {
    files: ["src/components/**/*.tsx"],
    ignores: TESTS,
    rules: { "app/no-effects-in-components": "error", "app/no-timers-in-components": "error" },
  },
  {
    files: ["src/components/avatar.tsx", "src/components/crop-dialog.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  { files: ["e2e/**/*.ts"], rules: { "no-empty-pattern": "off" } },
  { files: ["e2e/**/*.spec.ts"], rules: { "app/no-numeric-timeouts": "error" } },
]);
