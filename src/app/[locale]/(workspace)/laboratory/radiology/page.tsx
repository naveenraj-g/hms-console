import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LabListPage } from "@/modules/laboratory/server/laboratory-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("laboratory.worklist");
  return { title: t("radiology.title") };
}

export default function RadiologyPage({ searchParams }: PageProps<"/[locale]/laboratory/radiology">) {
  return <LabListPage discipline="radiology" searchParams={searchParams} />;
}
