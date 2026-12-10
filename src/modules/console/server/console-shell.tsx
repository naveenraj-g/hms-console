import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Sidebar, SidebarFooter, SidebarInset, SidebarProvider, SidebarRail } from "@/components/ui/sidebar";
import { ConsoleTopbar } from "../client/shell/console-topbar";
import { AccountSkeleton, SidebarBodySkeleton } from "../client/shell/sidebar-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarAccount, SidebarMenus, TopbarBreadcrumb, TopbarLauncher } from "./shell-slots";

const MAIN_ID = "main-content";

/**
 * Frame of every signed-in page: collapsible sidebar (module switcher, menu, account), top bar
 * with breadcrumb, and the page itself. The frame is static; the menu, breadcrumb and account
 * stream in because they depend on the user.
 *
 * `SidebarInset` renders the page's <main>, so pages inside must not add their own.
 */
export async function ConsoleShell({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("nav");

  return (
    <SidebarProvider>
      <a
        href={`#${MAIN_ID}`}
        className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm shadow focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t("skipToContent")}
      </a>
      <Sidebar collapsible="icon" aria-label={t("sidebar.label")}>
        <Suspense fallback={<SidebarBodySkeleton />}>
          <SidebarMenus />
        </Suspense>
        <SidebarFooter>
          <Suspense fallback={<AccountSkeleton />}>
            <SidebarAccount />
          </Suspense>
        </SidebarFooter>
        <SidebarRail aria-label={t("sidebar.toggle")} title={t("sidebar.toggle")} />
      </Sidebar>
      <SidebarInset id={MAIN_ID} tabIndex={-1} className="min-w-0 outline-none">
        <ConsoleTopbar
          launcher={
            <Suspense fallback={<Skeleton className="size-7 rounded-lg" />}>
              <TopbarLauncher />
            </Suspense>
          }
        >
          <Suspense>
            <TopbarBreadcrumb />
          </Suspense>
        </ConsoleTopbar>
        {/* One content width for every page; a page that wants less (a form) narrows itself. */}
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
