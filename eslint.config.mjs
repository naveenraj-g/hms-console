import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Module boundaries (see CLAUDE.md, "Project structure"):
// - feature modules (marketing, console, ...) never import each other; shared code goes in modules/shared
// - modules/shared never imports a feature module
// - client code never imports server code
//
// ESLint replaces (does not merge) a rule when two config blocks match the same file, so every block
// below lists ALL patterns that apply to its files. Add a new feature module by copying a block.
const feature = (name) => ({
  group: [`@/modules/${name}/**`],
  message: "Feature modules must not import each other. Move shared code to src/modules/shared.",
});
const server = {
  group: ["@/modules/*/server/**", "@/modules/shared/server/**"],
  message: "Client code must not import server code. Pass data down as props from a Server Component.",
};

const restrict = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // marketing
  restrict(["src/modules/marketing/**/*.{ts,tsx}"], [feature("console"), feature("administration")]),
  restrict(["src/modules/marketing/client/**/*.{ts,tsx}"], [feature("console"), feature("administration"), server]),

  // console
  restrict(["src/modules/console/**/*.{ts,tsx}"], [feature("marketing"), feature("administration")]),
  restrict(["src/modules/console/client/**/*.{ts,tsx}"], [feature("marketing"), feature("administration"), server]),

  // administration (hospital master data)
  restrict(["src/modules/administration/**/*.{ts,tsx}"], [feature("marketing"), feature("console")]),
  restrict(["src/modules/administration/client/**/*.{ts,tsx}"], [feature("marketing"), feature("console"), server]),

  // shared (depends on no feature module)
  restrict(["src/modules/shared/**/*.{ts,tsx}"], [feature("marketing"), feature("console"), feature("administration")]),
  restrict(["src/modules/shared/client/**/*.{ts,tsx}"], [feature("marketing"), feature("console"), feature("administration"), server]),

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
