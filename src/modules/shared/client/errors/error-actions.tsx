import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Links shown under not-found and forbidden screens. */
export function ErrorActions({ console: showConsole = true, primary = true }: { console?: boolean; primary?: boolean }) {
  const t = useTranslations("errors.actions");

  return (
    <>
      <Link href="/" className={cn(buttonVariants({ variant: primary ? "default" : "outline" }))}>
        {t("home")}
      </Link>
      {showConsole ? (
        <Link href="/console" className={cn(buttonVariants({ variant: "outline" }))}>
          {t("console")}
        </Link>
      ) : null}
    </>
  );
}
