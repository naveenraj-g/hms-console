import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BillingSoonPage } from "@/modules/billing/server/billing-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.soon.advancePayment");
  return { title: t("title") };
}

export default function BillingAdvancePaymentPage() {
  return <BillingSoonPage area="advancePayment" />;
}
