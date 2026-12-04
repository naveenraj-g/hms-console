import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Noto_Sans_Devanagari, Noto_Sans_Tamil } from "next/font/google";
import Script from "next/script";
import NextTopLoader from "nextjs-toploader";
import { NextIntlClientProvider } from "next-intl";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { getLocale, getMessages } from "next-intl/server";
import "../globals.css";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { routing } from "@/i18n/routing";
import { AccentSync } from "@/modules/shared/client/theme/accent-sync";
import { ThemeProvider } from "@/modules/shared/client/theme/theme-provider";
import { accentInitScript } from "@/modules/shared/entities/theme/accents";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Inter, Geist and Red Hat have no Devanagari or Tamil glyphs. The browser falls back to these per glyph,
// and only downloads them when a page actually contains that script (unicode-range, no preload).
const notoDevanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", preload: false });
const notoTamil = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-tamil", preload: false });

export const metadata: Metadata = {
  title: "DrGodly HMS",
  description: "Hospital management on FHIR R4.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const messages = await getMessages();

  // Client Components only receive the namespaces they use.
  const clientMessages = {
    auth: { buttons: messages.auth.buttons },
    common: { brand: messages.common.brand, brandSuffix: messages.common.brandSuffix, language: messages.common.language },
    errors: messages.errors,
    appearance: messages.appearance,
    table: messages.table,
  };

  return (
    <html
      lang={locale}
      // next-themes and the accent script set attributes on <html> before hydration.
      suppressHydrationWarning
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable, notoDevanagari.variable, notoTamil.variable)}
    >
      <body className="min-h-full flex flex-col">
        {/* Applies the saved accent colour before first paint (no flash). Next injects it into <head>. */}
        <Script id="accent-init" strategy="beforeInteractive">
          {accentInitScript}
        </Script>
        <AccentSync />
        <ThemeProvider>
          {/* Thin progress bar on navigation, coloured by the accent (--progress-bar in themes.css). */}
          <NextTopLoader showSpinner={false} color="var(--progress-bar)" />
          <NextIntlClientProvider messages={clientMessages}>
            {/* URL search-param state (nuqs) for every client component below. */}
            <NuqsAdapter>
              <TooltipProvider>{children}</TooltipProvider>
            </NuqsAdapter>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
