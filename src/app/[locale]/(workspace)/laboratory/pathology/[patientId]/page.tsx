import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LabBenchPage } from "@/modules/laboratory/server/laboratory-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("laboratory.worklist");
  return { title: t("pathology.title") };
}

export default function PathologyPatientPage({ params, searchParams }: PageProps<"/[locale]/laboratory/pathology/[patientId]">) {
  return <LabBenchPage discipline="pathology" params={params} searchParams={searchParams} />;
}
