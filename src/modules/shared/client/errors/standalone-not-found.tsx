"use client";

import { useSyncExternalStore } from "react";
import { NextIntlClientProvider } from "next-intl";
import { TooltipProvider } from "@/components/ui/tooltip";
import { routing } from "@/i18n/routing";
import { AccentSync } from "@/modules/shared/client/theme/accent-sync";
import { ThemeProvider } from "@/modules/shared/client/theme/theme-provider";
import { ErrorActions } from "./error-actions";
import { ErrorHeader } from "./error-header";
import { ErrorView } from "./error-view";
import enCommon from "../../../../../messages/en/common.json";
import enAppearance from "../../../../../messages/en/appearance.json";
import enAuth from "../../../../../messages/en/auth.json";
import enErrors from "../../../../../messages/en/errors.json";
import hiCommon from "../../../../../messages/hi/common.json";
import hiAppearance from "../../../../../messages/hi/appearance.json";
import hiAuth from "../../../../../messages/hi/auth.json";
import hiErrors from "../../../../../messages/hi/errors.json";
import taCommon from "../../../../../messages/ta/common.json";
import taAppearance from "../../../../../messages/ta/appearance.json";
import taAuth from "../../../../../messages/ta/auth.json";
import taErrors from "../../../../../messages/ta/errors.json";

// Only what the header and the 404 body use, so this page stays small.
const pick = (common: typeof enCommon, appearance: typeof enAppearance, auth: typeof enAuth, errors: typeof enErrors) => ({
  common: common.common,
  appearance: appearance.appearance,
  auth: { buttons: auth.auth.buttons },
  errors: errors.errors,
});
const MESSAGES = {
  en: pick(enCommon, enAppearance, enAuth, enErrors),
  hi: pick(hiCommon, hiAppearance, hiAuth, hiErrors),
  ta: pick(taCommon, taAppearance, taAuth, taErrors),
};
type Locale = keyof typeof MESSAGES;

const subscribeNever = () => () => {};

/** An unmatched URL has no layout, so the language comes from the first path segment (/hi/...). */
function localeFromPath(): Locale {
  const first = window.location.pathname.split("/")[1];
  return (routing.locales as readonly string[]).includes(first) ? (first as Locale) : routing.defaultLocale;
}

/**
 * The whole 404 document for URLs that match no route (`global-not-found.tsx`). No layout runs
 * for these, so it carries its own providers, header and <html>. The server snapshot is the default
 * language so hydration matches; the browser then reads the real one from the URL.
 */
export function StandaloneNotFound({ fontClassName }: { fontClassName: string }) {
  const locale = useSyncExternalStore(subscribeNever, localeFromPath, () => routing.defaultLocale);

  return (
    <html lang={locale} suppressHydrationWarning className={`h-full font-sans antialiased ${fontClassName}`}>
      <body className="flex min-h-full flex-col">
        <AccentSync />
        <ThemeProvider>
          <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Kolkata">
            <TooltipProvider>
              <ErrorHeader />
              <main className="flex flex-1 flex-col">
                <ErrorView kind="notFound">
                  <ErrorActions />
                </ErrorView>
              </main>
            </TooltipProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
