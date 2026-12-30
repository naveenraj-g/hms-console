import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BedsPage } from "@/modules/inpatient/server/inpatient-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("inpatient.beds");
  return { title: t("title") };
}

export default function InpatientBedsPage({ searchParams }: PageProps<"/[locale]/inpatient/beds">) {
  return <BedsPage searchParams={searchParams} />;
}
