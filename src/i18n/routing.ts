import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // Add new locales here (and a matching messages/<locale>/ folder).
  locales: ["en", "hi", "ta"],
  defaultLocale: "en",
  // Every URL carries its locale (/en/about, /ta/about); "/" redirects to the user's locale.
  localePrefix: "always",
});
