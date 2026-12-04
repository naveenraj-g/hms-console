import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StandaloneNotFound } from "@/modules/shared/client/errors/standalone-not-found";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = { title: "404 | DrGodly HMS" };

// URLs that match no route at all (the language layout is the root layout, so not-found.tsx cannot catch these).
export default function GlobalNotFound() {
  return <StandaloneNotFound fontClassName={inter.variable} />;
}
