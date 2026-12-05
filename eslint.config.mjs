import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "_shazz*/**",
    "**/*backup*/**",
    "**/*backup*",
    "**/*.bak*",
    "**/*.before-*",
    "**/*.pre-*",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
