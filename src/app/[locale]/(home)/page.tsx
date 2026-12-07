import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ClinicLanding } from "@/modules/marketing/client/clinic/clinic-landing";
import { ACTIVE_LANDING } from "@/modules/marketing/entities/landing";
import { ProductLanding } from "@/modules/marketing/server/product-landing";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations(ACTIVE_LANDING === "clinic" ? "clinic.meta" : "home.meta");
  return { title: t("title"), description: t("description") };
}

export default function HomePage() {
  return ACTIVE_LANDING === "clinic" ? <ClinicLanding /> : <ProductLanding />;
}
