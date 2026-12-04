import type { IamApp } from "@/modules/shared/entities/auth/iam-context";
import { firstHref, navAppFromIam } from "./navigation";

/** A tile in the app launcher (the grid in the top bar). */
export interface LauncherApp {
  id: string;
  slug: string;
  name: string;
  /** App path without the locale prefix (the locale-aware Link adds it). */
  href: string;
}

/**
 * Turns the applications IAM gives a user into launcher tiles. IAM stores no address for an app, only
 * its menu, so an app opens at its first menu page, and only when this console serves that page
 * (`toPath` accepts the link). An IAM app this console does not serve yet is left out rather than shown
 * as a tile that leads nowhere. It appears as soon as its module and menu links exist here.
 */
export function launcherApps(
  apps: readonly IamApp[],
  { toPath }: { toPath: (href: string | null) => string | null },
): LauncherApp[] {
  return apps.flatMap((app): LauncherApp[] => {
    const here = navAppFromIam(app, toPath);
    const href = here && firstHref(here);
    return href ? [{ id: app.id, slug: app.slug, name: app.name, href }] : [];
  });
}
