import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { CapMarker } from "@/modules/marketing/client/cap-marker";
import { PageHeader } from "@/modules/marketing/client/page-header";
import { ResourceChip } from "@/modules/marketing/client/resource-chip";
import { getCategory, getModule, modules, relatedModules } from "@/modules/marketing/entities/modules-data";

export function generateStaticParams() {
  return modules.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/modules/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTranslations("modulesPage.detail");
  const mod = getModule(slug);
  if (!mod) return { title: t("notFoundTitle"), robots: { index: false } };

  const tModules = await getTranslations("modules");
  return {
    title: t("metaTitle", { name: tModules(`${mod.slug}.name`) }),
    description: tModules(`${mod.slug}.summary`),
  };
}

export default function ModulePage({ params }: PageProps<"/[locale]/modules/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-14 h-64 w-full max-w-6xl" />}>
      <ModuleContent params={params} />
    </Suspense>
  );
}

async function ModuleContent({ params }: { params: PageProps<"/[locale]/modules/[slug]">["params"] }) {
  const { slug } = await params;
  const mod = getModule(slug);
  if (!mod) notFound();

  const t = await getTranslations("modulesPage.detail");
  const tModules = await getTranslations("modules");
  const tCategories = await getTranslations("categories");
  const tCommon = await getTranslations("common.nav");

  const category = getCategory(mod.category);
  const related = relatedModules(mod);
  const covers = tModules.raw(`${mod.slug}.covers`) as string[];

  return (
    <>
      <PageHeader title={tModules(`${mod.slug}.name`)} intro={tModules(`${mod.slug}.summary`)}>
        <nav aria-label={t("breadcrumb")} className="mb-6 flex items-center gap-2 text-sm text-(--dg-muted)">
          <Link href="/modules" className="underline-offset-4 hover:underline">
            {tCommon("modules")}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="flex items-center gap-2 text-(--dg-ink)">
            <CapMarker color={category.cap} />
            {tCategories(`${category.id}.name`)}
          </span>
        </nav>
      </PageHeader>

      <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-10">
          <section className="space-y-3">
            <h2 className="text-2xl font-bold">{t("whatItDoes")}</h2>
            <p className="dg-prose text-(--dg-muted)">{tModules(`${mod.slug}.overview`)}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-2xl font-bold">{t("whatItCovers")}</h2>
            <ul className="dg-prose list-disc space-y-2 pl-5 marker:text-(--dg-primary)">
              {covers.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-8">
          <section className="space-y-3 rounded-xl border border-(--dg-line) bg-(--dg-surface) p-5">
            <h2 className="text-lg font-semibold">{t("resources")}</h2>
            <ul className="flex flex-wrap gap-2">
              {mod.resources.map((r) => (
                <li key={r}>
                  <ResourceChip resource={r} />
                </li>
              ))}
            </ul>
            {tModules.has(`${mod.slug}.note`) && (
              <p className="text-sm text-(--dg-muted)">{tModules(`${mod.slug}.note`)}</p>
            )}
          </section>

          {related.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">{t("worksWith")}</h2>
              <p className="text-sm text-(--dg-muted)">{t("worksWithHint")}</p>
              <ul className="space-y-2">
                {related.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/modules/${m.slug}`} className="font-medium underline underline-offset-4">
                      {tModules(`${m.slug}.name`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
