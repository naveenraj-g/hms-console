import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PharmacyPatientPage } from "@/modules/pharmacy/server/pharmacy-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pharmacy.list");
  return { title: t("title") };
}

export default function PharmacyPatient({ params, searchParams }: PageProps<"/[locale]/pharmacy/patients/[patientId]">) {
  return <PharmacyPatientPage params={params} searchParams={searchParams} />;
}
