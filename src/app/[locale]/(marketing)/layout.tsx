import { Suspense } from "react";
import { IBM_Plex_Mono, Red_Hat_Display } from "next/font/google";
import "@/modules/client/marketing/marketing.css";
import { SiteHeader } from "@/modules/client/marketing/site-header";
import { SiteFooter } from "@/modules/client/marketing/site-footer";
import { HeaderWithSession } from "@/modules/server/auth/session-slots";

const redHat = Red_Hat_Display({ subsets: ["latin"], variable: "--font-dg" });
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dg-mono",
});

export default function MarketingLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <div className={`dg flex min-h-svh flex-col ${redHat.variable} ${plexMono.variable}`}>
      <Suspense fallback={<SiteHeader signedIn={false} />}>
        <HeaderWithSession />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
