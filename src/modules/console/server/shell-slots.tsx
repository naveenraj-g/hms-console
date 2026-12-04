import { getSession } from "@/modules/shared/server/auth/get-session";
import { AppLauncher } from "../client/shell/app-launcher";
import { AccountMenu } from "../client/shell/account-menu";
import { NavBreadcrumb } from "../client/shell/nav-breadcrumb";
import { NavMenu } from "../client/shell/nav-menu";
import { getLauncherApps, getNavigation } from "./navigation";

/**
 * Server wrappers that read the request (session, IAM) and hand plain data to the client UI.
 * Each sits in its own <Suspense>, so the shell paints at once and these fill in.
 */
export async function SidebarMenus() {
  return <NavMenu apps={await getNavigation()} />;
}

export async function TopbarBreadcrumb() {
  return <NavBreadcrumb apps={await getNavigation()} />;
}

export async function SidebarAccount() {
  const session = await getSession();
  if (!session) return null;
  const { name, email, image } = session.user;
  return <AccountMenu user={{ name, email, image }} />;
}

export async function TopbarLauncher() {
  return <AppLauncher apps={await getLauncherApps()} />;
}
