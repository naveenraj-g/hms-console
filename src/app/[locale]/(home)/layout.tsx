import { Suspense } from "react";
import { Bricolage_Grotesque, IBM_Plex_Mono } from "next/font/google";
import "@/modules/marketing/client/marketing.css";
import { ClinicFooter } from "@/modules/marketing/client/clinic/clinic-footer";
import { ClinicHeader } from "@/modules/marketing/client/clinic/clinic-header";
import { SiteFooter } from "@/modules/marketing/client/site-footer";
import { SiteHeader } from "@/modules/marketing/client/site-header";
import { ACTIVE_LANDING } from "@/modules/marketing/entities/landing";
import { ClinicHeaderWithSession, HeaderWithSession } from "@/modules/marketing/server/session-slots";

// The home page has its own layout because its header and footer belong to the page chosen in `entities/landing.ts`.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-clinic" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-dg-mono", preload: false });

export default function HomeLayout({ children }: LayoutProps<"/[locale]">) {
  const clinic = ACTIVE_LANDING === "clinic";

  return (
    <div className={`dg flex min-h-svh flex-col ${plexMono.variable} ${display.variable}`}>
      <Suspense fallback={clinic ? <ClinicHeader signedIn={false} /> : <SiteHeader signedIn={false} />}>
        {clinic ? <ClinicHeaderWithSession /> : <HeaderWithSession />}
      </Suspense>
      <main className="flex-1">{children}</main>
      {clinic ? <ClinicFooter /> : <SiteFooter />}
    </div>
  );
}
