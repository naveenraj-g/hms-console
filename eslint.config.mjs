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

// Every feature module. Add a new one here (its folder is src/modules/<name>).
const FEATURES = ["marketing", "console", "administration", "patients", "scheduling", "admissions", "practitioner", "laboratory", "nurse", "billing", "pharmacy", "inpatient"];
const others = (name) => FEATURES.filter((other) => other !== name).map(feature);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // One block per feature module (and one for shared): each lists every other feature as forbidden, and
  // its client code additionally forbids server code.
  ...FEATURES.flatMap((name) => [
    restrict([`src/modules/${name}/**/*.{ts,tsx}`], others(name)),
    restrict([`src/modules/${name}/client/**/*.{ts,tsx}`], [...others(name), server]),
  ]),

  // shared (depends on no feature module)
  restrict(["src/modules/shared/**/*.{ts,tsx}"], FEATURES.map(feature)),
  restrict(["src/modules/shared/client/**/*.{ts,tsx}"], [...FEATURES.map(feature), server]),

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
