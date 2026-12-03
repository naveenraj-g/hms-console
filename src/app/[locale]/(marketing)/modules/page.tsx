import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/modules/marketing/client/page-header";
import { ModuleDirectory } from "@/modules/marketing/client/module-directory";
import { categories, modules } from "@/modules/marketing/entities/modules-data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("modulesPage.meta");
  return { title: t("title"), description: t("description") };
}

export default function ModulesPage() {
  const t = useTranslations("modulesPage");

  return (
    <>
      <PageHeader
        title={t("title")}
        intro={t("intro", { moduleCount: modules.length, categoryCount: categories.length })}
      />
      <div className="mx-auto w-full max-w-6xl px-5">
        <ModuleDirectory showSummary />
      </div>
    </>
  );
}
