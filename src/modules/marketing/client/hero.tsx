import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FhirPanel } from "./fhir-panel";

export function Hero() {
  const t = useTranslations();

  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-16 pb-12 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
      <div className="space-y-7">
        <h1 className="text-4xl font-bold sm:text-5xl lg:text-[3.5rem]">{t("home.hero.title")}</h1>
        <p className="dg-prose text-lg text-(--dg-muted)">{t("home.hero.text")}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/modules" className={cn(buttonVariants({ size: "lg" }))}>
            {t("common.actions.browseModules")}
          </Link>
          <Link href="/fhir" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
            {t("common.actions.howFhirIsUsed")}
          </Link>
        </div>
      </div>
      <FhirPanel />
    </section>
  );
}
