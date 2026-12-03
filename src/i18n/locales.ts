import type { routing } from "./routing";

type Locale = (typeof routing.locales)[number];

/** Each language written in itself. Add an entry here when you add a locale to routing.ts. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  hi: "हिन्दी",
  ta: "தமிழ்",
};
