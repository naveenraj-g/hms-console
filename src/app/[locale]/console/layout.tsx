import { ConsoleHeader } from "@/modules/console/client/console-header";

export default function ConsoleLayout({ children }: LayoutProps<"/[locale]/console">) {
  return (
    <div className="flex min-h-svh flex-col">
      <ConsoleHeader />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
