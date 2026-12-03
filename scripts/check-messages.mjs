// Checks that every locale in messages/ mirrors messages/en: same files, same keys, same array
// lengths, and the same ICU arguments ({name}, {count, plural, ...}). Run: pnpm i18n:check
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("../messages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const source = "en";

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    statSync(p).isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
};
const jsonFiles = (locale) =>
  walk(join(root, locale))
    .filter((f) => f.endsWith(".json"))
    .map((f) => relative(join(root, locale), f).replaceAll("\\", "/"))
    .sort();

const isObject = (v) => v && typeof v === "object" && !Array.isArray(v);
const args = (s) => {
  const found = new Set();
  for (const m of s.matchAll(/\{\s*(\w+)\s*(?:,|\})/g)) found.add(m[1]);
  return [...found].sort().join(",");
};

const problems = [];
function compare(en, tr, path) {
  if (isObject(en)) {
    if (!isObject(tr)) return problems.push(`${path}: expected an object`);
    for (const k of Object.keys(en)) (k in tr ? compare(en[k], tr[k], `${path}.${k}`) : problems.push(`${path}.${k}: missing`));
    for (const k of Object.keys(tr)) if (!(k in en)) problems.push(`${path}.${k}: not in ${source}`);
  } else if (Array.isArray(en)) {
    if (!Array.isArray(tr) || tr.length !== en.length) problems.push(`${path}: expected ${en.length} items`);
    else en.forEach((v, i) => compare(v, tr[i], `${path}[${i}]`));
  } else if (typeof tr !== "string" || !tr.trim()) {
    problems.push(`${path}: empty or not a string`);
  } else if (args(en) !== args(tr)) {
    problems.push(`${path}: ICU arguments differ (${args(en) || "none"} vs ${args(tr) || "none"})`);
  }
}

const locales = readdirSync(root).filter((d) => d !== source && statSync(join(root, d)).isDirectory());
const enFiles = jsonFiles(source);

for (const locale of locales) {
  const files = jsonFiles(locale);
  for (const f of enFiles) if (!files.includes(f)) problems.push(`${locale}/${f}: file missing`);
  for (const f of files) if (!enFiles.includes(f)) problems.push(`${locale}/${f}: file not in ${source}`);
  for (const f of enFiles.filter((f) => files.includes(f))) {
    compare(JSON.parse(readFileSync(join(root, source, f), "utf8")), JSON.parse(readFileSync(join(root, locale, f), "utf8")), `${locale}/${f}`);
  }
}

if (problems.length) {
  console.error(`i18n: ${problems.length} problem(s)\n` + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log(`i18n: OK (${locales.join(", ") || "no other locales"} match ${source}, ${enFiles.length} files each)`);
