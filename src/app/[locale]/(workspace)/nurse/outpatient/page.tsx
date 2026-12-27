import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { OutpatientPage } from "@/modules/nurse/server/outpatient-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nurse.outpatient");
  return { title: t("title") };
}

export default function NurseOutpatientPage({ searchParams }: PageProps<"/[locale]/nurse/outpatient">) {
  return <OutpatientPage searchParams={searchParams} />;
}
