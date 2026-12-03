import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/modules/shared/client/locale/locale-switcher";
import { ThemeMenu } from "@/modules/shared/client/theme/theme-menu";

/** Top bar for the signed-in console. A full sidebar shell comes later. */
export function ConsoleHeader() {
  const t = useTranslations();

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-6 px-4">
        <div className="flex items-center gap-6">
          <Link href="/console" className="flex items-baseline gap-2 font-semibold tracking-tight">
            <span>{t("common.brand")}</span>
            <span className="text-sm font-medium text-muted-foreground">{t("common.brandSuffix")}</span>
          </Link>
          <nav aria-label={t("common.nav.label")} className="flex items-center gap-4 text-sm">
            <Link href="/console" className="text-muted-foreground hover:text-foreground">
              {t("appearance.nav.console")}
            </Link>
            <Link href="/console/settings/appearance" className="text-muted-foreground hover:text-foreground">
              {t("appearance.nav.appearance")}
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeMenu />
        </div>
      </div>
    </header>
  );
}
