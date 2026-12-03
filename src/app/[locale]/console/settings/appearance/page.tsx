import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { AppearanceSettings } from "@/modules/console/client/appearance-settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("appearance.page.meta");
  return { title: t("title") };
}

export default function AppearancePage() {
  const t = useTranslations("appearance.page");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <AppearanceSettings />
    </main>
  );
}
