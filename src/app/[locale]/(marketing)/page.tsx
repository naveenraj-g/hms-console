import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Hero } from "@/modules/marketing/client/hero";
import { PatientJourney } from "@/modules/marketing/client/patient-journey";
import { ModuleDirectory } from "@/modules/marketing/client/module-directory";
import { FhirTeaser } from "@/modules/marketing/client/fhir-teaser";
import { AccessSection } from "@/modules/marketing/client/access-section";
import { FaqSection } from "@/modules/marketing/client/faq-section";
import { CtaBand } from "@/modules/marketing/client/cta-band";
import { CtaWithSession } from "@/modules/marketing/server/session-slots";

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
