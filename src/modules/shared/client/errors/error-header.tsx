import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/modules/shared/client/locale/locale-switcher";
import { ThemeMenu } from "@/modules/shared/client/theme/theme-menu";

/**
 * Slim top bar for error screens that render outside the marketing and console layouts
 * (an unmatched URL, or a failure in the language layout). Brand link, language, theme.
 */
export function ErrorHeader() {
  const t = useTranslations("common");

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-baseline gap-2 font-semibold tracking-tight">
          <span>{t("brand")}</span>
          <span className="text-sm font-medium text-muted-foreground">{t("brandSuffix")}</span>
        </Link>
        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeMenu />
        </div>
      </div>
    </header>
  );
}
