"use client";

import { useState } from "react";
import { ChevronRightIcon, ChevronsUpDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { findActiveNav, firstHref, type NavApp, type NavItem } from "../../entities/navigation";
import { NavIcon } from "./nav-icon";

/** Brand tile + current module. With more than one module it becomes the module switcher. */
function ModuleSwitcher({ apps, current }: { apps: readonly NavApp[]; current: NavApp }) {
  const t = useTranslations("nav");
  const brand = useTranslations("common");
  const router = useRouter();
  const { isMobile } = useSidebar();

  const label = (
    <>
      <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
        {brand("brand").charAt(0)}
      </div>
      <div className="grid flex-1 text-start leading-tight">
        <span className="truncate text-sm font-semibold">{current.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {brand("brand")} {brand("brandSuffix")}
        </span>
      </div>
    </>
  );

  if (apps.length < 2) {
    return (
      <SidebarMenuButton size="lg" render={<Link href="/console" />}>
        {label}
      </SidebarMenuButton>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton size="lg" aria-label={t("modules.switch")} />}>
        {label}
        <ChevronsUpDownIcon aria-hidden="true" className="ms-auto size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side={isMobile ? "bottom" : "right"} sideOffset={8} className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("modules.label")}</DropdownMenuLabel>
          {apps.map((app) => {
            const href = firstHref(app);
            return (
              <DropdownMenuItem
                key={app.id}
                disabled={!href}
                aria-current={app.id === current.id ? "true" : undefined}
                onClick={() => href && router.push(href)}
              >
                {app.name}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NavLeaf({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.label}
        isActive={active}
        render={<Link href={item.href!} aria-current={active ? "page" : undefined} />}
      >
        <NavIcon name={item.icon} />
        <span>{item.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavBranch({ item, activeId }: { item: NavItem; activeId?: string }) {
  const containsActive = !!item.items?.some((sub) => sub.id === activeId);
  const [open, setOpen] = useState(containsActive);
  const [prevActive, setPrevActive] = useState(containsActive);

  if (containsActive !== prevActive) {
    setPrevActive(containsActive);
    if (containsActive) setOpen(true);
  }

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="group/collapsible"
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger render={<SidebarMenuButton tooltip={item.label} />}>
        <NavIcon name={item.icon} />
        <span>{item.label}</span>
        <ChevronRightIcon
          aria-hidden="true"
          className="ms-auto transition-transform group-has-data-[panel-open]/collapsible:rotate-90 rtl:rotate-180 rtl:group-has-data-[panel-open]/collapsible:rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {item.items?.map((sub) => (
            <SidebarMenuSubItem key={sub.id}>
              <SidebarMenuSubButton
                isActive={sub.id === activeId}
                render={<Link href={sub.href ?? "#"} aria-current={sub.id === activeId ? "page" : undefined} />}
              >
                <span>{sub.label}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * Sidebar header and menu. The module shown is the one the current page belongs to; pages that
 * are in no menu (an error screen, say) keep the first module.
 */
export function NavMenu({ apps }: { apps: readonly NavApp[] }) {
  "use no memo"; // reads the pathname through stable objects (see the data table components)
  const pathname = usePathname();
  const active = findActiveNav(apps, pathname);
  const current = active?.app ?? apps[0];
  if (!current) return null;

  return (
    <>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <ModuleSwitcher apps={apps} current={current} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {current.groups.map((group) => (
          <SidebarGroup key={group.id}>
            {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
            <SidebarMenu>
              {group.items.map((item) =>
                item.items ? (
                  <NavBranch key={item.id} item={item} activeId={active?.item?.id} />
                ) : (
                  <NavLeaf key={item.id} item={item} active={item.id === active?.item?.id} />
                ),
              )}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </>
  );
}
