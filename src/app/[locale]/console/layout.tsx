import { ConsoleShell } from "@/modules/console/server/console-shell";

export default function ConsoleLayout({ children }: LayoutProps<"/[locale]/console">) {
  return <ConsoleShell>{children}</ConsoleShell>;
}

// Signed-in area: the shell (sidebar + top bar) wraps every page below.
