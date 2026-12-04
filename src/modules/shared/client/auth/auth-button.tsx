"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getPathname } from "@/i18n/navigation";
import { startIamAuth, type AuthMode } from "./auth-client";

type ButtonProps = React.ComponentProps<typeof Button>;

/** Sends the visitor straight to IAM's sign-in (mode="signin") or sign-up (mode="signup") page. */
export function AuthButton({
  mode = "signin",
  // After IAM returns the user, /auth/continue sends them to the page for their role.
  callbackPath = "/auth/continue",
  variant,
  size,
  className,
}: {
  mode?: AuthMode;
  callbackPath?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}) {
  const t = useTranslations("auth.buttons");
  const locale = useLocale();
  const [pending, setPending] = useState(false);

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
      onClick={async () => {
        setPending(true);
        // Come back to the same language after IAM returns the user.
        const { error } = await startIamAuth(mode, getPathname({ href: callbackPath, locale }));
        if (error) setPending(false);
      }}
    >
      {pending ? t("redirecting") : mode === "signup" ? t("signUp") : t("signIn")}
    </Button>
  );
}
