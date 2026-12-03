import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/modules/marketing/client/page-header";
import { ResourceChip } from "@/modules/marketing/client/resource-chip";
import { resourceIndex } from "@/modules/marketing/entities/modules-data";

const reasonKeys = ["vocabulary", "handoffs", "connect"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("fhir.meta");
  return { title: t("title"), description: t("description") };
}

export default function FhirPage() {
  const t = useTranslations("fhir");
  const tModules = useTranslations("modules");
  const index = resourceIndex();

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />

      <section className="mx-auto w-full max-w-6xl px-5 pb-14">
        <dl className="grid gap-10 md:grid-cols-3">
          {reasonKeys.map((key) => (
            <div key={key} className="space-y-2">
              <dt className="text-lg font-semibold">{t(`reasons.${key}.title`)}</dt>
              <dd className="text-(--dg-muted)">{t(`reasons.${key}.text`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5">
        <div className="mb-6 max-w-2xl space-y-2">
          <h2 className="text-3xl font-bold">{t("tableTitle")}</h2>
          <p className="text-(--dg-muted)">{t("tableIntro", { count: index.length })}</p>
        </div>

        <ul className="divide-y divide-(--dg-line) border-y border-(--dg-line)">
          {index.map(({ resource, modules }) => (
            <li key={resource} className="grid gap-3 py-4 md:grid-cols-[14rem_1fr] md:gap-8">
              <div>
                <ResourceChip resource={resource} />
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
                {modules.map((m) => (
                  <li key={m.slug}>
                    <Link
                      href={`/modules/${m.slug}`}
                      className="underline decoration-(--dg-line) underline-offset-4 hover:decoration-(--dg-primary)"
                    >
                      {tModules(`${m.slug}.name`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
