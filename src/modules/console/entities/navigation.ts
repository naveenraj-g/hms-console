import type { IamApp, IamMenuNode } from "@/modules/shared/entities/auth/iam-context";

/**
 * Navigation model for the console sidebar. Plain data with labels already translated, so the
 * client needs no messages for it. Hrefs have no locale prefix (the locale-aware Link adds it).
 *
 * Shape: app (a hospital module) -> groups (labelled sections) -> items -> optional sub-items.
 */
export interface NavItem {
  id: string;
  label: string;
  /** Absent on a collapsible parent that only holds sub-items. */
  href?: string;
  /** A lucide icon name ("layout-dashboard"). Unknown names fall back to a default icon. */
  icon?: string;
  items?: NavItem[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export interface NavApp {
  id: string;
  slug: string;
  name: string;
  groups: NavGroup[];
}

/** An item of the built-in console menu, before translation and permission filtering. */
export interface LocalNavItem {
  id: ConsoleItemId;
  href: string;
  icon: string;
  /** Needed IAM permission key. Absent means every signed-in user. */
  permission?: string;
}

export type ConsoleGroupId = "overview" | "settings" | "examples";
export type ConsoleItemId = "dashboard" | "appearance" | "dataTable" | "form";

export interface LocalNavGroup {
  id: ConsoleGroupId;
  items: readonly LocalNavItem[];
}

/**
 * The console's own pages (not a hospital module). Labels are the `nav.groups.<id>` and
 * `nav.items.<id>` messages. Hospital modules do not go here: they come from IAM (see `navAppFromIam`).
 */
export const CONSOLE_NAV: readonly LocalNavGroup[] = [
  { id: "overview", items: [{ id: "dashboard", href: "/console", icon: "layout-dashboard" }] },
  { id: "settings", items: [{ id: "appearance", href: "/console/settings/appearance", icon: "palette" }] },
  { id: "examples", items: [
    { id: "dataTable", href: "/console/examples/table", icon: "table-2", permission: "patient:read" },
    { id: "form", href: "/console/examples/form", icon: "square-pen" },
  ] },
];

/**
 * Top-level URL segments that already mean something else, so an IAM app cannot use them as its
 * slug (its module would live at /<slug>). "console" is the console's own app.
 */
export const RESERVED_APP_SLUGS: readonly string[] = ["about", "api", "auth", "console", "fhir", "modules"];

/**
 * Turns an IAM app into a menu. `toPath` returns the app path for a link, or null when this app
 * does not serve it (IAM links can belong to other apps); such entries, and groups left empty by
 * that, are dropped. Nodes IAM marks invisible are dropped too (they only carry permission keys).
 */
export function navAppFromIam(app: IamApp, toPath: (href: string | null) => string | null): NavApp | null {
  if (RESERVED_APP_SLUGS.includes(app.slug)) return null;

  function toItem(node: IamMenuNode): NavItem | null {
    if (!node.isVisible) return null;
    const children = node.children.flatMap((child) => toItem(child) ?? []);
    const href = toPath(node.href) ?? undefined;
    if (node.type === "GROUP" || children.length > 0) {
      return children.length > 0 ? { id: node.id, label: node.label, icon: node.icon ?? undefined, items: children } : null;
    }
    return href ? { id: node.id, label: node.label, href, icon: node.icon ?? undefined } : null;
  }

  const groups: NavGroup[] = [];
  const loose: NavItem[] = [];
  for (const node of app.menus) {
    if (!node.isVisible) continue;
    if (node.type === "GROUP") {
      const items = node.children.flatMap((child) => toItem(child) ?? []);
      if (items.length > 0) groups.push({ id: node.id, label: node.label, items });
    } else {
      const item = toItem(node);
      if (item) loose.push(item);
    }
  }
  // Top-level entries that are not in a group get an unlabelled group first.
  if (loose.length > 0) groups.unshift({ id: `${app.id}:loose`, label: "", items: loose });

  return groups.length > 0 ? { id: app.id, slug: app.slug, name: app.name, groups } : null;
}

/** "/console/x" is inside "/console" and "/console/x/y", not "/consolexyz". */
const isWithin = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function* walk(items: readonly NavItem[], trail: readonly NavItem[] = []): Generator<{ item: NavItem; trail: readonly NavItem[] }> {
  for (const item of items) {
    const here = [...trail, item];
    yield { item, trail: here };
    if (item.items) yield* walk(item.items, here);
  }
}

export interface ActiveNav {
  app: NavApp;
  /** Absent when the page belongs to the app but is in none of its menus (a hidden route). */
  group?: NavGroup;
  item?: NavItem;
  /** From the top item down to the active one (for breadcrumbs). Empty without `item`. */
  trail: readonly NavItem[];
}

/**
 * Which app and menu entry the current path belongs to. `pathname` has no locale prefix.
 *
 * 1. The first URL segment is the app slug ("/pharmacy/orders" is in the "pharmacy" app), so even
 *    a page that is in no menu (a hidden route) still shows the right module.
 * 2. Inside that app, the entry with the longest matching href wins, so
 *    "/console/settings/appearance" selects Appearance and not the Dashboard at "/console".
 * 3. If no app has that slug, the longest matching href across all apps decides.
 */
export function findActiveNav(apps: readonly NavApp[], pathname: string): ActiveNav | null {
  const slug = pathname.split("/")[1];
  const bySlug = apps.find((app) => app.slug === slug);

  let best: ActiveNav | null = null;
  for (const app of bySlug ? [bySlug] : apps) {
    for (const group of app.groups) {
      for (const { item, trail } of walk(group.items)) {
        if (!item.href || !isWithin(pathname, item.href)) continue;
        if (!best || item.href.length > (best.item?.href?.length ?? 0)) best = { app, group, trail, item };
      }
    }
  }
  return best ?? (bySlug ? { app: bySlug, trail: [] } : null);
}

/** First page of a module (in menu order), used as the entry point when the user opens it. */
export function firstHref(app: NavApp): string | undefined {
  const find = (items: readonly NavItem[]): string | undefined => {
    for (const item of items) {
      const href = item.href ?? find(item.items ?? []);
      if (href) return href;
    }
  };
  for (const group of app.groups) {
    const href = find(group.items);
    if (href) return href;
  }
}
