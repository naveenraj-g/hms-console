import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BillingPatientPage } from "@/modules/billing/server/billing-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.list.order");
  return { title: t("title") };
}

export default function LabOrdersPatientPage({ params, searchParams }: PageProps<"/[locale]/billing/lab-orders/[patientId]">) {
  return <BillingPatientPage kind="order" params={params} searchParams={searchParams} />;
}
