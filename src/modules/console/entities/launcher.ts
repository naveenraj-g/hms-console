import type { IamApp } from "@/modules/shared/entities/auth/iam-context";
import { firstHref, navAppFromIam } from "./navigation";

/** A tile in the app launcher (the grid in the top bar). */
export interface LauncherApp {
  id: string;
  slug: string;
  name: string;
  /** An app path (no locale prefix) when `external` is false, otherwise an absolute URL. */
  href: string;
  external: boolean;
}

/**
 * Turns the applications IAM gives a user into launcher tiles.
 *
 * IAM stores no address for an app, only its menu. So an app is opened:
 * - here, at its first menu page, when this app serves one (`toPath` accepts the link), or
 * - in the legacy DrGodly app at `/bezs/<slug>` (the address that app uses for its apps) when
 *   `legacyOrigin` is set. Without it, apps this console does not serve are left out rather
 *   than shown as dead tiles.
 */
export function launcherApps(
  apps: readonly IamApp[],
  { toPath, legacyOrigin }: { toPath: (href: string | null) => string | null; legacyOrigin?: string },
): LauncherApp[] {
  return apps.flatMap((app): LauncherApp[] => {
    const here = navAppFromIam(app, toPath);
    const href = here && firstHref(here);
    if (href) return [{ id: app.id, slug: app.slug, name: app.name, href, external: false }];
    if (legacyOrigin) {
      return [{ id: app.id, slug: app.slug, name: app.name, href: `${legacyOrigin}/bezs/${encodeURIComponent(app.slug)}`, external: true }];
    }
    return [];
  });
}

/** Origin of the legacy app from config, or undefined unless it is a valid http(s) URL. */
export function parseLegacyOrigin(value: string | undefined): string | undefined {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : undefined;
  } catch {
    return undefined;
  }
}
