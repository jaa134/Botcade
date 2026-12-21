import { createConfigForNuxt } from "@nuxt/eslint-config/flat";
import stylistic from "@stylistic/eslint-plugin";
import prettier from "eslint-config-prettier/flat";

// Keep small, related declarations together. Give larger statements room on both sides.
const separatedStatements = [
  "function",
  "multiline-block-like",
  "multiline-const",
  "multiline-let",
  "multiline-type",
  "multiline-export",
  "multiline-expression",
  "multiline-return",
];

export default createConfigForNuxt(
  {},
  { ignores: ["playwright-report/**", "test-results/**"] },
  {
    files: ["**/*.{ts,vue}"],
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/naming-convention": ["error", { selector: "typeLike", format: ["PascalCase"] }],
    },
  },
  {
    files: ["app/components/**/*.vue"],
    rules: {
      "vue/multi-word-component-names": "error",
    },
  },
  prettier,
  {
    files: ["**/*.{ts,vue,mjs}"],
    plugins: { "@stylistic": stylistic },
    rules: {
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "any", prev: "import", next: "import" },
        { blankLine: "always", prev: "*", next: separatedStatements },
        { blankLine: "always", prev: separatedStatements, next: "*" },
      ],
    },
  },
  {
    files: ["**/*.vue"],
    rules: { "vue/padding-line-between-blocks": ["error", "always"] },
  },
);
