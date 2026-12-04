import { ConsoleShell } from "@/modules/console/server/console-shell";

/**
 * Shell (sidebar + top bar) for every signed-in area: /console and each hospital module at /<slug>
 * (for example /pharmacy). The first URL segment is the app slug. The proxy already requires a
 * session for any path that is not public, so a new module folder here is private by default.
 */
export default function WorkspaceLayout({ children }: LayoutProps<"/[locale]">) {
  return <ConsoleShell>{children}</ConsoleShell>;
}
