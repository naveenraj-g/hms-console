import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AdmissionsPage } from "@/modules/inpatient/server/inpatient-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("inpatient.admissions");
  return { title: t("title") };
}

export default function InpatientAdmissionsPage({ searchParams }: PageProps<"/[locale]/inpatient/admissions">) {
  return <AdmissionsPage searchParams={searchParams} />;
}
