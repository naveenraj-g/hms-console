import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/modules/client/marketing/hero";
import { PatientJourney } from "@/modules/client/marketing/patient-journey";
import { ModuleDirectory } from "@/modules/client/marketing/module-directory";
import { FhirTeaser } from "@/modules/client/marketing/fhir-teaser";
import { AccessSection } from "@/modules/client/marketing/access-section";
import { FaqSection } from "@/modules/client/marketing/faq-section";
import { CtaBand } from "@/modules/client/marketing/cta-band";
import { CtaWithSession } from "@/modules/server/auth/session-slots";

export const metadata: Metadata = {
  title: "DrGodly HMS: hospital management on FHIR R4",
  description:
    "A modular hospital management system on a FHIR R4 backend: registration, billing, labs, pharmacy, wards and more, working from one patient record.",
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <PatientJourney />

      <section className="mx-auto w-full max-w-6xl px-5 py-8">
        <div className="mb-8 max-w-2xl space-y-3">
          <h2 className="text-3xl font-bold">Modules for every department</h2>
          <p className="text-(--dg-muted)">
            Pick the modules a hospital needs. Each has its own page with what it covers and the FHIR
            resources behind it.
          </p>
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
