/**
 * Accent colours the user can pick. Teal is the default and lives in :root / .dark
 * (globals.css); the others are defined in src/app/themes.css as [data-accent="<id>"].
 * Plain data, no framework imports. Display names are in messages (appearance.accents.<id>).
 */
export const ACCENTS = [
  { id: "teal", swatch: "#0f766e" },
  { id: "blue", swatch: "#2563eb" },
  { id: "violet", swatch: "#7c3aed" },
  { id: "green", swatch: "#15803d" },
  { id: "rose", swatch: "#e11d48" },
  { id: "slate", swatch: "#52525b" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];

export const DEFAULT_ACCENT: AccentId = "teal";
export const DEFAULT_MODE = "light";

/** localStorage keys (mode is managed by next-themes, accent by useAccent). */
export const MODE_STORAGE_KEY = "hms-theme";
export const ACCENT_STORAGE_KEY = "hms-accent";

export function isAccentId(value: unknown): value is AccentId {
  return ACCENTS.some((a) => a.id === value);
}

/** Saved accent from localStorage (browser only); falls back to the default. */
export function readSavedAccent(): AccentId {
  try {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
    return isAccentId(saved) ? saved : DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

/**
 * Runs in <head> before first paint so the saved accent is applied without a flash.
 * Same job next-themes does for the light/dark class.
 */
export const accentInitScript = `(function(){try{var a=localStorage.getItem(${JSON.stringify(
  ACCENT_STORAGE_KEY,
)});var ok=${JSON.stringify(ACCENTS.map((x) => x.id))};document.documentElement.dataset.accent=ok.indexOf(a)>-1?a:${JSON.stringify(
  DEFAULT_ACCENT,
)};}catch(e){document.documentElement.dataset.accent=${JSON.stringify(DEFAULT_ACCENT)};}})();`;
