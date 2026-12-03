import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { CapMarker } from "@/modules/client/marketing/cap-marker";
import { PageHeader } from "@/modules/client/marketing/page-header";
import { ResourceChip } from "@/modules/client/marketing/resource-chip";
import { getCategory, getModule, modules, relatedModules } from "@/modules/shared/marketing/modules-data";

export function generateStaticParams() {
  return modules.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/modules/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const mod = getModule(slug);
  if (!mod) return { title: "Module not found | DrGodly HMS", robots: { index: false } };
  return { title: `${mod.name} | DrGodly HMS`, description: mod.summary };
}

export default function ModulePage({ params }: PageProps<"/modules/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-14 h-64 w-full max-w-6xl" />}>
      <ModuleContent params={params} />
    </Suspense>
  );
}

async function ModuleContent({ params }: { params: PageProps<"/modules/[slug]">["params"] }) {
  const { slug } = await params;
  const mod = getModule(slug);
  if (!mod) notFound();

  const category = getCategory(mod.category);
  const related = relatedModules(mod);

  return (
    <>
      <PageHeader title={mod.name} intro={mod.summary}>
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-(--dg-muted)">
          <Link href="/modules" className="underline-offset-4 hover:underline">
            Modules
          </Link>
          <span aria-hidden="true">/</span>
          <span className="flex items-center gap-2 text-(--dg-ink)">
            <CapMarker color={category.cap} />
            {category.name}
          </span>
        </nav>
      </PageHeader>

      <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-10">
          <section className="space-y-3">
            <h2 className="text-2xl font-bold">What it does</h2>
            <p className="dg-prose text-(--dg-muted)">{mod.overview}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-2xl font-bold">What it covers</h2>
            <ul className="dg-prose list-disc space-y-2 pl-5 marker:text-(--dg-primary)">
              {mod.covers.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-8">
          <section className="space-y-3 rounded-xl border border-(--dg-line) bg-(--dg-surface) p-5">
            <h2 className="text-lg font-semibold">FHIR R4 resources</h2>
            <ul className="flex flex-wrap gap-2">
              {mod.resources.map((r) => (
                <li key={r}>
                  <ResourceChip resource={r} />
                </li>
              ))}
            </ul>
            {mod.note && <p className="text-sm text-(--dg-muted)">{mod.note}</p>}
          </section>

          {related.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Works closely with</h2>
              <p className="text-sm text-(--dg-muted)">Modules that share the most resources with this one.</p>
              <ul className="space-y-2">
                {related.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/modules/${m.slug}`} className="font-medium underline underline-offset-4">
                      {m.name}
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
