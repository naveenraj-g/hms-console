import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export interface ViewOption {
  id: string;
  label: string;
  /** Where choosing it goes (a link, so the choice is in the address and survives a refresh). */
  href: string;
  icon?: ReactNode;
}

/**
 * A small switch between ways of looking at the same list (a table, a hierarchy). Each option is a link, so the
 * choice lives in the URL: shareable, works with Back, and needs no script. `label` names the group.
 */
export function ViewToggle({ label, current, options }: { label: string; current: string; options: ViewOption[] }) {
  return (
    <nav aria-label={label}>
      <ul className="inline-flex gap-0.5 rounded-lg bg-muted p-0.5 text-sm">
        {options.map((option) => (
          <li key={option.id}>
            <Link
              href={option.href}
              aria-current={option.id === current ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 [&_svg]:size-4",
                option.id === current && "bg-background text-foreground shadow-sm",
              )}
            >
              {option.icon}
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
