import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LabBenchPage } from "@/modules/laboratory/server/laboratory-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("laboratory.worklist");
  return { title: t("radiology.title") };
}

export default function RadiologyPatientPage({ params, searchParams }: PageProps<"/[locale]/laboratory/radiology/[patientId]">) {
  return <LabBenchPage discipline="radiology" params={params} searchParams={searchParams} />;
}
