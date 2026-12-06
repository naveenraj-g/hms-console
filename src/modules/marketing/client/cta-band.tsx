import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AuthButton } from "@/modules/shared/client/auth/auth-button";
import { OpenConsoleLink } from "@/modules/shared/client/auth/open-console-link";

export function CtaBand({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations();

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-8">
      <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-(--dg-primary) p-8 text-white md:flex-row md:items-center md:p-10">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold md:text-3xl">
            {signedIn ? t("home.cta.signedInTitle") : t("home.cta.signedOutTitle")}
          </h2>
          <p className="max-w-xl text-white/85">
            {signedIn ? t("home.cta.signedInText") : t("home.cta.signedOutText")}
          </p>
        </div>
        {signedIn ? (
          <OpenConsoleLink className={cn(buttonVariants({ size: "lg", variant: "secondary" }), "shrink-0")}>
            {t("common.actions.openConsole")}
          </OpenConsoleLink>
        ) : (
          <div className="flex shrink-0 flex-wrap gap-3">
            <AuthButton mode="signup" size="lg" variant="secondary" />
            <AuthButton
              mode="signin"
              size="lg"
              variant="ghost"
              className="text-white hover:bg-white/10 hover:text-white"
            />
          </div>
        )}
      </div>
    </section>
  );
}
