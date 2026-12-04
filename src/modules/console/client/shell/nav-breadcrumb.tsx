"use client";

import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { findActiveNav, type NavApp } from "../../entities/navigation";

/** Module > section > page, taken from the same menu as the sidebar (so it needs no extra config). */
export function NavBreadcrumb({ apps }: { apps: readonly NavApp[] }) {
  "use no memo";
  const t = useTranslations("nav.breadcrumb");
  const active = findActiveNav(apps, usePathname());
  if (!active) return null;

  // Group label is skipped when empty; the last crumb is the current page.
  const crumbs = [
    { key: "app", label: active.app.name, href: undefined },
    ...(active.group?.label ? [{ key: "group", label: active.group.label, href: undefined }] : []),
    ...active.trail.map((item) => ({ key: item.id, label: item.label, href: item.href })),
  ];

  return (
    <Breadcrumb aria-label={t("label")} className="hidden min-w-0 sm:block">
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.key}>
              <BreadcrumbItem className={last ? "min-w-0" : "hidden md:inline-flex"}>
                {last ? (
                  <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                ) : crumb.href ? (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.label}</BreadcrumbLink>
                ) : (
                  <span>{crumb.label}</span>
                )}
              </BreadcrumbItem>
              {last ? null : <BreadcrumbSeparator className="hidden md:block" />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
