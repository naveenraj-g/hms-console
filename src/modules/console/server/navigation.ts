import "server-only";

import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { servedAppPath } from "@/modules/shared/entities/auth/post-login";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { launcherApps, type LauncherApp } from "../entities/launcher";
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
  const [t, pt, iam] = await Promise.all([
    getTranslations("nav"),
    getTranslations("patients.portal.nav"),
    getRequestIamContext(),
  ]);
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

  const hasPatientAccess =
    Boolean(iam) &&
    (granted.has("patient:read") || granted.has("patients:read") || granted.has("patient-portal:read"));

  if (hasPatientAccess && !modules.some((app) => app.slug === "patient")) {
    modules.push({
      id: "patient-portal",
      slug: "patient",
      name: pt("moduleName"),
      groups: [
        {
          id: "patient-main",
          label: pt("groupLabel"),
          items: [
            { id: "patient-dashboard", label: pt("dashboard"), href: "/patient", icon: "layout-dashboard" },
            { id: "patient-profile", label: pt("profile"), href: "/patient/profile", icon: "user-cog" },
            { id: "patient-records", label: pt("medicalRecords"), href: "/patient/medical-records", icon: "file-text" },
            {
              id: "patient-appointments",
              label: pt("appointmentsGroup"),
              icon: "calendar-clock",
              items: [
                { id: "patient-appointments-all", label: pt("appointments"), href: "/patient/appointments" },
                { id: "patient-appointments-book", label: pt("book"), href: "/patient/appointments/book" },
              ],
            },
            {
              id: "patient-intake",
              label: pt("intakeGroup"),
              icon: "clipboard-list",
              items: [
                { id: "patient-intake-voice", label: pt("voice"), href: "/patient/appointments/intake" },
                { id: "patient-intake-chat", label: pt("chat"), href: "/patient/intake" },
              ],
            },
            {
              id: "patient-ask-ai",
              label: pt("askAiGroup"),
              icon: "heart-pulse",
              items: [
                { id: "patient-ask-ai-voice", label: pt("voice"), href: "/patient/consultation/voice" },
                { id: "patient-ask-ai-chat", label: pt("chat"), href: "/patient/consultation/chat" },
              ],
            },
          ],
        },
      ],
    });
  }

  return [consoleApp, ...modules];
}

/**
 * Tiles for the app launcher: the console itself, then every application IAM gives the user that this
 * console serves (see `launcherApps`). Call inside <Suspense>.
 */
export async function getLauncherApps(): Promise<LauncherApp[]> {
  const [t, iam] = await Promise.all([getTranslations("nav"), getRequestIamContext()]);
  const consoleTile: LauncherApp = { id: "console", slug: "console", name: t("consoleApp"), href: "/console" };

  const modules = launcherApps(iam?.apps ?? [], {
    toPath: (href) => servedAppPath(href, routing.locales),
  });
  return [consoleTile, ...modules];
}
