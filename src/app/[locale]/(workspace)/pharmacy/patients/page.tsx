import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PharmacyListPage } from "@/modules/pharmacy/server/pharmacy-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pharmacy.list");
  return { title: t("title") };
}

export default function PharmacyPatientsPage({ searchParams }: PageProps<"/[locale]/pharmacy/patients">) {
  return <PharmacyListPage searchParams={searchParams} />;
}
