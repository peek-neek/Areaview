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
    "next-env.d.ts",
    // Generated output (git-ignored, but ESLint doesn't read .gitignore).
    // .trigger/tmp holds Trigger.dev's bundled builds, over a gigabyte of
    // minified JS that runs ESLint out of memory.
    ".trigger/**",
    "launch-video/out/**",
    "public/vendor/**",
    // Installed agent skills: templates for other frameworks, not app code.
    ".agents/**",
    ".claude/**",
  ]),
]);

export default eslintConfig;
