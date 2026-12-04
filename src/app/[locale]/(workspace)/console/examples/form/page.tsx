import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DemoForm } from "@/modules/console/client/examples/demo-form";
import { submitDemoForm } from "@/modules/console/server/demo-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("formDemo");
  return { title: t("meta.title") };
}

export default async function FormExamplePage() {
  const t = await getTranslations("formDemo");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <DemoForm action={submitDemoForm} />
    </div>
  );
}
