"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Tamil } from "next/font/google";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import "./globals.css";
import { routing } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { ErrorView } from "@/modules/shared/client/errors/error-view";
import en from "../../messages/en/errors.json";
import hi from "../../messages/hi/errors.json";
import ta from "../../messages/ta/errors.json";

// Same fonts as the language layout (globals.css needs all three variables or the font rule is dropped).
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const notoDevanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", preload: false });
const notoTamil = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-tamil", preload: false });

const MESSAGES = { en, hi, ta } as const;
type Locale = keyof typeof MESSAGES;

/** The language layout is gone here, so read the locale from the URL (/hi/...). */
function localeFromPath(): Locale {
  const first = window.location.pathname.split("/")[1];
  return (routing.locales as readonly string[]).includes(first) ? (first as Locale) : routing.defaultLocale;
}

const subscribeNever = () => () => {};

function Reload({ retry }: { retry: () => void }) {
  const t = useTranslations("errors.actions");
  return <Button onClick={() => retry()}>{t("retry")}</Button>;
}

/**
 * Replaces the whole document when the root layout itself fails, so it needs its own html and body.
 * Reuses ErrorView, and restores the saved colour mode and accent by hand (no theme provider runs here).
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // The server snapshot is the default locale, so hydration matches; the client then reads the URL's.
  const locale = useSyncExternalStore(subscribeNever, localeFromPath, () => routing.defaultLocale);
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  useEffect(() => {
    console.error(error);
    try {
      const mode = localStorage.getItem("hms-theme");
      const dark = mode === "dark" || (mode !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.classList.toggle("dark", dark);
      const accent = localStorage.getItem("hms-accent");
      if (accent) document.documentElement.dataset.accent = accent;
    } catch {
      // Storage can be blocked; the default light teal theme is fine.
    }
  }, [error]);

  return (
    <html lang={locale} suppressHydrationWarning className={`h-full font-sans antialiased ${inter.variable} ${notoDevanagari.variable} ${notoTamil.variable}`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Kolkata">
          <main className="flex flex-1 flex-col">
            <ErrorView kind="error" reference={digest}>
              <Reload retry={retry} />
            </ErrorView>
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
