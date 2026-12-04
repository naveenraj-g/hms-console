"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { LocaleSwitcher } from "@/modules/shared/client/locale/locale-switcher";
import { ThemeMenu } from "@/modules/shared/client/theme/theme-menu";

/** Bar above every console page: sidebar toggle, breadcrumb and app launcher (passed in), language and theme. */
export function ConsoleTopbar({ children, launcher }: { children?: React.ReactNode; launcher?: React.ReactNode }) {
  const t = useTranslations("nav.sidebar");

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur supports-backdrop-filter:bg-background/70">
      <SidebarTrigger aria-label={t("toggle")} className="-ms-1" />
      <Separator orientation="vertical" className="me-2 data-vertical:h-4 data-vertical:self-auto" />
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
      <div className="flex items-center gap-2">
        {/* Reads the URL (usePathname), which is only known per request on routes with a dynamic segment ([id]). */}
        <Suspense fallback={<div className="h-8 w-14" aria-hidden="true" />}>
          <LocaleSwitcher />
        </Suspense>
        <ThemeMenu />
        {launcher}
      </div>
    </header>
  );
}
