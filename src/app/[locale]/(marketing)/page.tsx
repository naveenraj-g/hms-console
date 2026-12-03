import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Hero } from "@/modules/client/marketing/hero";
import { PatientJourney } from "@/modules/client/marketing/patient-journey";
import { ModuleDirectory } from "@/modules/client/marketing/module-directory";
import { FhirTeaser } from "@/modules/client/marketing/fhir-teaser";
import { AccessSection } from "@/modules/client/marketing/access-section";
import { FaqSection } from "@/modules/client/marketing/faq-section";
import { CtaBand } from "@/modules/client/marketing/cta-band";
import { CtaWithSession } from "@/modules/server/auth/session-slots";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home.meta");
  return { title: t("title"), description: t("description") };
}

export default function HomePage() {
  const t = useTranslations("home.directory");

  return (
    <>
      <Hero />
      <PatientJourney />

      <section className="mx-auto w-full max-w-6xl px-5 py-8">
        <div className="mb-8 max-w-2xl space-y-3">
          <h2 className="text-3xl font-bold">{t("title")}</h2>
          <p className="text-(--dg-muted)">{t("intro")}</p>
        </div>
        <ModuleDirectory />
      </section>

      <FhirTeaser />
      <AccessSection />
      <FaqSection />

      <Suspense fallback={<CtaBand signedIn={false} />}>
        <CtaWithSession />
      </Suspense>
    </>
  );
}
