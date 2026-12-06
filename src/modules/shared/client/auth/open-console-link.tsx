import type { ReactNode } from "react";
import { useLocale } from "next-intl";
import { getPathname } from "@/i18n/navigation";

/**
 * "Open console" for a signed-in visitor: goes through `/auth/continue`, which asks IAM for the user's role and sends them to
 * that role's landing page (administration, front office, ...), or to `/console` when IAM has none. A plain link on purpose:
 * `/auth/continue` is a route handler that redirects, so a client-side `<Link>` would prefetch it (an IAM call for every visitor
 * who merely sees the button) and could not follow its redirect as a page navigation.
 */
export function OpenConsoleLink({ className, children }: { className?: string; children: ReactNode }) {
  const locale = useLocale();
  return (
    <a href={getPathname({ href: "/auth/continue", locale })} className={className}>
      {children}
    </a>
  );
}
