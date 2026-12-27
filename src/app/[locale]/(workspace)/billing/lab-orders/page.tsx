import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BillingListPage } from "@/modules/billing/server/billing-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.list.order");
  return { title: t("title") };
}

export default function LabOrdersListPage({ searchParams }: PageProps<"/[locale]/billing/lab-orders">) {
  return <BillingListPage kind="order" searchParams={searchParams} />;
}
