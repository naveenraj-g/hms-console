import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthButton } from "@/modules/shared/client/auth/auth-button";
import { OpenConsoleLink } from "@/modules/shared/client/auth/open-console-link";

export function SiteFooter() {
  const t = useTranslations("common");

  return (
    <footer className="mt-24 border-t border-(--dg-line)">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <p className="text-lg font-semibold tracking-tight">
            {t("brand")} {t("brandSuffix")}
          </p>
          <p className="dg-prose text-sm text-(--dg-muted)">{t("footer.tagline")}</p>
        </div>
        <nav aria-label={t("footer.explore")} className="space-y-2 text-sm">
          <p className="font-medium">{t("footer.explore")}</p>
          <ul className="space-y-2 text-(--dg-muted)">
            <li><Link href="/modules" className="hover:text-(--dg-ink)">{t("nav.modules")}</Link></li>
            <li><Link href="/fhir" className="hover:text-(--dg-ink)">{t("nav.fhir")}</Link></li>
            <li><Link href="/about" className="hover:text-(--dg-ink)">{t("nav.about")}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t("footer.staff")} className="space-y-2 text-sm">
          <p className="font-medium">{t("footer.staff")}</p>
          <ul className="space-y-2 text-(--dg-muted)">
            <li><AuthButton mode="signin" variant="link" className="h-auto p-0 font-normal text-(--dg-muted) hover:text-(--dg-ink)" /></li>
            <li><OpenConsoleLink className="hover:text-(--dg-ink)">{t("footer.console")}</OpenConsoleLink></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-(--dg-line) py-5 text-center text-xs text-(--dg-muted)">
        {t("footer.copyright")}
      </div>
    </footer>
  );
}
