import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LabListPage } from "@/modules/laboratory/server/laboratory-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("laboratory.worklist");
  return { title: t("pathology.title") };
}

export default function PathologyPage({ searchParams }: PageProps<"/[locale]/laboratory/pathology">) {
  return <LabListPage discipline="pathology" searchParams={searchParams} />;
}
