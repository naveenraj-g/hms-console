import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { WardPage } from "@/modules/nurse/server/ward-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nurse.ward");
  return { title: t("title") };
}

export default function NurseInpatientPage() {
  return <WardPage />;
}
