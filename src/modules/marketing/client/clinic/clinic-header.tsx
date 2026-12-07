import { PhoneIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { AuthButton } from "@/modules/shared/client/auth/auth-button";
import { OpenConsoleLink } from "@/modules/shared/client/auth/open-console-link";
import { LocaleSwitcher } from "@/modules/shared/client/locale/locale-switcher";
import { ThemeMenu } from "@/modules/shared/client/theme/theme-menu";
import { CLINIC } from "../../entities/clinic";

export function ClinicHeader({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("clinic");

  return (
    <header className="border-b border-(--dg-line)">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-2">
        <Link href="/" className="clinic-display text-lg font-semibold">
          <span className="sm:hidden">{CLINIC.shortName}</span>
          <span className="hidden sm:inline">{CLINIC.name}</span>
        </Link>
        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeMenu />
          {signedIn ? (
            <OpenConsoleLink className={cn(buttonVariants({ variant: "ghost" }))}>{t("header.console")}</OpenConsoleLink>
          ) : (
            <AuthButton mode="signin" variant="ghost" />
          )}
          <a href={CLINIC.phoneHref} className={cn(buttonVariants())} aria-label={`${t("actions.call")} ${CLINIC.phoneDisplay}`}>
            <PhoneIcon data-icon="inline-start" />
            {t("actions.call")}
          </a>
        </div>
      </div>
    </header>
  );
}
