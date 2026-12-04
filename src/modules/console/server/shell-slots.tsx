import { connection } from "next/server";
import { getSession } from "@/modules/shared/server/auth/get-session";
import { AppLauncher } from "../client/shell/app-launcher";
import { AccountMenu } from "../client/shell/account-menu";
import { NavBreadcrumb } from "../client/shell/nav-breadcrumb";
import { NavMenu } from "../client/shell/nav-menu";
import { getLauncherApps, getNavigation } from "./navigation";

/**
 * Server wrappers that read the request (session, IAM) and hand plain data to the client UI.
 * Each sits in its own <Suspense>, so the shell paints at once and these fill in.
 *
 * Each starts with `await connection()`: it marks the slot as request-time work BEFORE anything else runs.
 * Without it, Next's prerender check can see a read of the current time (translations, formatting, fetch
 * timing) that happens ahead of the request data and fail the route with "unstable value Date.now()".
 */
export async function SidebarMenus() {
  await connection();
  return <NavMenu apps={await getNavigation()} />;
}

export async function TopbarBreadcrumb() {
  await connection();
  return <NavBreadcrumb apps={await getNavigation()} />;
}

export async function SidebarAccount() {
  await connection();
  const session = await getSession();
  if (!session) return null;
  const { name, email, image } = session.user;
  return <AccountMenu user={{ name, email, image }} />;
}

export async function TopbarLauncher() {
  await connection();
  return <AppLauncher apps={await getLauncherApps()} />;
}
