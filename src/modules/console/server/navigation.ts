import "server-only";

import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { servedAppPath } from "@/modules/shared/entities/auth/post-login";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { launcherApps, parseLegacyOrigin, type LauncherApp } from "../entities/launcher";
import { CONSOLE_NAV, navAppFromIam, type NavApp } from "../entities/navigation";

/**
 * The menu for the signed-in user: the console's own pages plus one entry per hospital module
 * IAM gives them. Call inside <Suspense> (reads the request).
 *
 * Both parts are filtered by the user's IAM permissions. IAM filters its own menus; for the
 * built-in pages we compare `permission` with the permission keys from IAM. If IAM cannot be
 * reached only pages without a permission requirement are shown (fail closed).
 */
export async function getNavigation(): Promise<NavApp[]> {
  const [t, iam] = await Promise.all([getTranslations("nav"), getRequestIamContext()]);
  const granted = new Set(iam?.permissions ?? []);

  const consoleApp: NavApp = {
    id: "console",
    slug: "console",
    name: t("consoleApp"),
    groups: CONSOLE_NAV.flatMap((group) => {
      const items = group.items
        .filter((item) => !item.permission || granted.has(item.permission))
        .map((item) => ({ id: item.id, label: t(`items.${item.id}`), href: item.href, icon: item.icon }));
      return items.length > 0 ? [{ id: group.id, label: t(`groups.${group.id}`), items }] : [];
    }),
  };

  const modules = (iam?.apps ?? []).flatMap(
    (app) => navAppFromIam(app, (href) => servedAppPath(href, routing.locales)) ?? [],
  );

  return [consoleApp, ...modules];
}

/**
 * Tiles for the app launcher: the console itself, then every application IAM gives the user
 * (opened here or in the legacy app, see `launcherApps`). `LEGACY_APP_ORIGIN` is the legacy app's
 * origin, for example http://localhost:4000. Call inside <Suspense>.
 */
export async function getLauncherApps(): Promise<LauncherApp[]> {
  const [t, iam] = await Promise.all([getTranslations("nav"), getRequestIamContext()]);
  const consoleTile: LauncherApp = { id: "console", slug: "console", name: t("consoleApp"), href: "/console", external: false };

  const modules = launcherApps(iam?.apps ?? [], {
    toPath: (href) => servedAppPath(href, routing.locales),
    legacyOrigin: parseLegacyOrigin(process.env.LEGACY_APP_ORIGIN),
  });
  return [consoleTile, ...modules];
}
