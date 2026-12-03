import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/modules/client/marketing/page-header";

const principleKeys = ["oneRecord", "standards", "modular", "identity"] as const;
const partKeys = ["console", "fhirServer", "iam"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("about.meta");
  return { title: t("title"), description: t("description") };
}

export default function AboutPage() {
  const t = useTranslations("about");
  const tCommon = useTranslations("common.actions");

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />

      <section className="mx-auto w-full max-w-6xl px-5 pb-14">
        <h2 className="mb-8 text-3xl font-bold">{t("principlesTitle")}</h2>
        <dl className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {principleKeys.map((key) => (
            <div key={key} className="space-y-2">
              <dt className="text-lg font-semibold">{t(`principles.${key}.title`)}</dt>
              <dd className="dg-prose text-(--dg-muted)">{t(`principles.${key}.text`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-y border-(--dg-line) bg-(--dg-surface)">
        <div className="mx-auto w-full max-w-6xl px-5 py-14">
          <h2 className="mb-8 text-3xl font-bold">{t("fitsTitle")}</h2>
          <ul className="grid gap-8 md:grid-cols-3">
            {partKeys.map((key) => (
              <li key={key} className="space-y-2">
                <h3 className="text-lg font-semibold">{t(`parts.${key}.name`)}</h3>
                <p className="text-(--dg-muted)">{t(`parts.${key}.text`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-wrap gap-3 px-5 py-14">
        <Link href="/modules" className={cn(buttonVariants({ size: "lg" }))}>
          {tCommon("browseModules")}
        </Link>
        <Link href="/fhir" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
          {tCommon("howFhirIsUsed")}
        </Link>
      </section>
    </>
  );
}
