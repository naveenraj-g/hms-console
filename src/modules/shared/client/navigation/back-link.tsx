"use client";

import { useEffect } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** The pages the user has been through in this area, newest last: what a back arrow needs to know where "back" is. */
const MAX_PAGES = 50;
const visited: string[] = [];

/**
 * Remembers the pages of an area (mount it once in the area's layout, which stays mounted while the user moves around in it).
 * Going to a new page adds it; going back to the one before drops the current one, so the list follows the browser history.
 */
export function NavigationTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (visited.at(-1) === pathname) return;
    if (visited.at(-2) === pathname) visited.pop();
    else visited.push(pathname);
    if (visited.length > MAX_PAGES) visited.shift();
  }, [pathname]);
  return null;
}

/**
 * The arrow in a page header. It goes back to the page the user came from, whatever it was (the patient list, the appointments
 * list...), through the router. When there is no earlier page in this area (the page was opened directly, or after a refresh)
 * it goes to `fallbackHref`, which is also its address, so it still works as a link (a new tab, no script).
 */
export function BackLink({ fallbackHref, label, className }: { fallbackHref: string; label: string; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href={fallbackHref}
      aria-label={label}
      title={label}
      className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), className)}
      onClick={(event) => {
        // A modified click (new tab, new window) keeps the link's own behaviour.
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (visited.length > 1) {
          event.preventDefault();
          router.back();
        }
      }}
    >
      <ArrowLeftIcon aria-hidden="true" />
    </Link>
  );
}
