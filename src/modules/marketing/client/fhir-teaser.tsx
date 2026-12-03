import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { resourceIndex } from "@/modules/marketing/entities/modules-data";

export function FhirTeaser() {
  const t = useTranslations("home.fhirTeaser");
  const top = resourceIndex().slice(0, 10);

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div className="space-y-5">
        <h2 className="text-3xl font-bold">{t("title")}</h2>
        <p className="dg-prose text-(--dg-muted)">{t("text")}</p>
        <Link href="/fhir" className={cn(buttonVariants({ variant: "outline" }))}>
          {t("cta")}
        </Link>
      </div>

      <div>
        <p className="mb-3 text-sm text-(--dg-muted)">{t("listLabel")}</p>
        <ul className="divide-y divide-(--dg-line) rounded-xl border border-(--dg-line) bg-(--dg-surface)">
          {top.map((r) => (
            <li key={r.resource} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="dg-code text-sm">{r.resource}</span>
              <span className="text-sm text-(--dg-muted)">{t("moduleCount", { count: r.modules.length })}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
