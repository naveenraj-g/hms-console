"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ErrorView } from "./error-view";

/**
 * Body for every `error.tsx`. Error boundaries must be Client Components, so the screens in each
 * area (root, marketing, console) are thin files that render this inside their own layout.
 */
export function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("errors.actions");
  // Server errors arrive with a digest only (the message is hidden on purpose).
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorView kind="error" reference={digest}>
      <Button onClick={() => retry()}>{t("retry")}</Button>
      <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
        {t("home")}
      </Link>
    </ErrorView>
  );
}
