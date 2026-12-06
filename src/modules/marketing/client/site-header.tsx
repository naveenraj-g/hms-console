import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AuthButton } from "@/modules/shared/client/auth/auth-button";
import { OpenConsoleLink } from "@/modules/shared/client/auth/open-console-link";
import { LocaleSwitcher } from "@/modules/shared/client/locale/locale-switcher";
import { ThemeMenu } from "@/modules/shared/client/theme/theme-menu";

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("common");

  const nav = [
    { href: "/modules", label: t("nav.modules") },
    { href: "/fhir", label: t("nav.fhir") },
    { href: "/about", label: t("nav.about") },
  ] as const;

  return (
    <header className="border-b border-(--dg-line) bg-(--dg-paper)">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" className="flex items-baseline gap-2 font-semibold tracking-tight">
          <span className="text-xl">{t("brand")}</span>
          <span className="text-sm font-medium text-(--dg-muted)">{t("brandSuffix")}</span>
        </Link>

        <nav aria-label={t("nav.label")} className="hidden items-center gap-7 text-[0.95rem] md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="text-(--dg-muted) hover:text-(--dg-ink)">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          <ThemeMenu />
          {signedIn ? (
            <OpenConsoleLink className={cn(buttonVariants({ size: "default" }))}>{t("actions.openConsole")}</OpenConsoleLink>
          ) : (
            <>
              <AuthButton mode="signin" variant="ghost" />
              <AuthButton mode="signup" />
            </>
          )}

          <details className="dg-menu relative md:hidden">
            <summary
              className="flex size-9 cursor-pointer items-center justify-center rounded-md border border-(--dg-line) bg-(--dg-surface)"
              aria-label={t("nav.openMenu")}
            >
              <span aria-hidden="true" className="block h-0.5 w-4 bg-(--dg-ink) shadow-[0_5px_0_var(--dg-ink),0_-5px_0_var(--dg-ink)]" />
            </summary>
            <nav
              aria-label={t("nav.mobileLabel")}
              className="absolute right-0 z-20 mt-2 flex w-44 flex-col rounded-md border border-(--dg-line) bg-(--dg-surface) p-1 shadow-sm"
            >
              {nav.map((item) => (
                <Link key={item.href} href={item.href} className="rounded px-3 py-2 hover:bg-(--dg-primary-soft)">
                  {item.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
