// Checks the settings this app needs before it is built or started, so a missing value fails loudly here instead of as a
// confusing error at the first sign-in. Values are never printed.
//
//   node scripts/check-env.mjs           every setting (before `next start`, or locally: pnpm env:check)
//   node scripts/check-env.mjs --build   only the NEXT_PUBLIC_* ones, which are written into the browser code at build time
//
// A hosting platform that injects the settings (Vercel, Docker) needs nothing else; locally `pnpm env:check` reads .env.

const BUILD_TIME = [
  ["NEXT_PUBLIC_APP_URL", "this app's own public address, e.g. https://console.example.com"],
  ["NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID", "the OAuth client id registered in IAM"],
];

const RUN_TIME = [
  ["BETTER_AUTH_SECRET", "signs this app's session cookies (openssl rand -base64 32)"],
  ["BETTER_AUTH_URL", "the IAM server's address (not this app's)"],
  ["BETTER_AUTH_CLIENT_SECRET", "the OAuth client secret registered in IAM"],
  ["FHIR_GRAPHQL_URL", "the fhir-gql gateway's /gql/fhir address"],
  ["HMS_API_URL", "the HMS server's /api/v1 address"],
  ["INPERSON_AGENT_URL", "the AI agents' base address (the diarization socket)"],
  ["FILENEST_API_URL", "the FileNest server's address"],
  ["FILENEST_PROJECT_ID", "the FileNest project"],
  ["FILENEST_API_KEY", "the FileNest API key"],
];

const URLS = ["NEXT_PUBLIC_APP_URL", "BETTER_AUTH_URL", "FHIR_GRAPHQL_URL", "HMS_API_URL", "INPERSON_AGENT_URL", "FILENEST_API_URL"];

const buildOnly = process.argv.includes("--build");
const wanted = buildOnly ? BUILD_TIME : [...BUILD_TIME, ...RUN_TIME];
const problems = [];
const warnings = [];

for (const [name, hint] of wanted) {
  if (!process.env[name]?.trim()) problems.push(`${name} is not set (${hint})`);
}

for (const name of URLS.filter((n) => wanted.some(([w]) => w === n))) {
  const value = process.env[name]?.trim();
  if (!value) continue;
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol)) problems.push(`${name} must start with http:// or https://`);
    if (url.pathname.replace(/\/$/, "") !== "" && name !== "FHIR_GRAPHQL_URL" && name !== "HMS_API_URL") warnings.push(`${name} has a path (${url.pathname}); it should normally be just the origin`);
  } catch {
    problems.push(`${name} is not a valid URL`);
  }
}

// A production build pointed at localhost is almost always a forgotten setting.
if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
  for (const name of URLS.filter((n) => wanted.some(([w]) => w === n))) {
    const value = process.env[name] ?? "";
    if (/localhost|127\.0\.0\.1/.test(value)) warnings.push(`${name} points at localhost in a production build`);
    if (name === "NEXT_PUBLIC_APP_URL" && value.startsWith("http://")) warnings.push("NEXT_PUBLIC_APP_URL is http://: session cookies are only marked Secure on https");
  }
}

// Optional but recommended: it keeps Server Action ids stable across deploys. It must be a base64 AES key (16, 24 or 32 bytes).
const actionsKey = process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY?.trim();
if (actionsKey) {
  const bytes = /^[A-Za-z0-9+/]+={0,2}$/.test(actionsKey) ? Buffer.from(actionsKey, "base64").length : 0;
  if (![16, 24, 32].includes(bytes)) problems.push("NEXT_SERVER_ACTIONS_ENCRYPTION_KEY must be base64 and decode to 16, 24 or 32 bytes (openssl rand -base64 32)");
} else if (buildOnly && (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production" || process.env.BUILD_STANDALONE === "1")) {
  warnings.push("NEXT_SERVER_ACTIONS_ENCRYPTION_KEY is not set: Server Action ids change on every build, so tabs left open during a deploy fail until reloaded");
}

if (!buildOnly && (process.env.BETTER_AUTH_SECRET ?? "").length > 0 && process.env.BETTER_AUTH_SECRET.length < 32) {
  warnings.push("BETTER_AUTH_SECRET is shorter than 32 characters");
}

for (const message of warnings) console.warn(`env warning: ${message}`);
if (problems.length > 0) {
  console.error(`\nenv check failed (${buildOnly ? "build" : "full"}):`);
  for (const message of problems) console.error(`  - ${message}`);
  console.error("\nSee .env.example and docs/DEPLOYMENT.md.\n");
  process.exit(1);
}
console.log(`env check OK (${wanted.length} settings, ${buildOnly ? "build time" : "all"})`);
