import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PatientMedicalRecords } from "@/modules/patients/client/portal/patient-medical-records";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.portal.medicalRecords");
  return { title: t("metaTitle") };
}

export default async function PatientMedicalRecordsPage() {
  const t = await getTranslations("patients.portal.medicalRecords");

  return (
    <div className="flex w-full flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <PatientMedicalRecords />
    </div>
  );
}
