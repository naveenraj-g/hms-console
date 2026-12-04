import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";
import { StandaloneNotFound } from "@/modules/shared/client/errors/standalone-not-found";

// Same fonts as the language layout. globals.css names all three variables in one font-family rule,
// and a single undefined variable invalidates the whole rule (the page would fall back to Times).
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const notoDevanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", preload: false });
const notoTamil = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-tamil", preload: false });

export const metadata: Metadata = { title: "404 | DrGodly HMS" };

// URLs that match no route at all (the language layout is the root layout, so not-found.tsx cannot catch these).
export default function GlobalNotFound() {
  return <StandaloneNotFound fontClassName={`${inter.variable} ${notoDevanagari.variable} ${notoTamil.variable}`} />;
}
