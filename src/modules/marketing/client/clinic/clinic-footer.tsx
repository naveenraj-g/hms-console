import { useTranslations } from "next-intl";
import { OpenConsoleLink } from "@/modules/shared/client/auth/open-console-link";
import { CLINIC } from "../../entities/clinic";

export function ClinicFooter() {
  const t = useTranslations("clinic");

  return (
    <footer className="border-t border-(--dg-line)">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-(--dg-muted)">
        <p>{CLINIC.name}</p>
        <OpenConsoleLink className="underline-offset-4 hover:text-(--dg-ink) hover:underline">{t("footer.staff")}</OpenConsoleLink>
      </div>
    </footer>
  );
}
