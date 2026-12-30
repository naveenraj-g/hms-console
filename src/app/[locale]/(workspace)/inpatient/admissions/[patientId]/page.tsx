import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PatientAdmissionsPage } from "@/modules/inpatient/server/inpatient-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("inpatient.admissions");
  return { title: t("title") };
}

export default function InpatientPatientPage({ params }: PageProps<"/[locale]/inpatient/admissions/[patientId]">) {
  return <PatientAdmissionsPage params={params} />;
}
