import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BillingPatientPage } from "@/modules/billing/server/billing-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.list.medicine");
  return { title: t("title") };
}

export default function MedicationsPatientPage({ params }: PageProps<"/[locale]/billing/medications/[patientId]">) {
  return <BillingPatientPage kind="medicine" params={params} />;
}
