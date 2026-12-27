import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BillingListPage } from "@/modules/billing/server/billing-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.list.medicine");
  return { title: t("title") };
}

export default function MedicationsListPage({ searchParams }: PageProps<"/[locale]/billing/medications">) {
  return <BillingListPage kind="medicine" searchParams={searchParams} />;
}
