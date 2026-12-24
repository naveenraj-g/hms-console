import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BillingListPage } from "@/modules/billing/server/billing-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.list");
  return { title: t("title") };
}

export default function BillingPatientsPage({ searchParams }: PageProps<"/[locale]/billing/patients">) {
  return <BillingListPage searchParams={searchParams} />;
}
