import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LabOrderPage } from "@/modules/laboratory/server/order-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("laboratory.work");
  return { title: t("title") };
}

export default function RadiologyOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  return <LabOrderPage discipline="radiology" params={params} />;
}
