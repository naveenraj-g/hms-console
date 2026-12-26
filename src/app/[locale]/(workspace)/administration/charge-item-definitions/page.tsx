import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DefinitionPlaceholder } from "@/modules/administration/server/definition-placeholder";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.definitions.charge");
  return { title: t("meta") };
}

export default function ChargeItemDefinitionsPage() {
  return <DefinitionPlaceholder kind="charge" />;
}
