"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { signOut } from "./auth-client";

export function SignOutButton() {
  const t = useTranslations("auth.buttons");
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        if (await signOut()) return;
        router.refresh();
        setPending(false);
      }}
    >
      {pending ? t("signingOut") : t("signOut")}
    </Button>
  );
}
