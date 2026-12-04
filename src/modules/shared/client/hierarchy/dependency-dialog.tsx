"use client";

import { useTranslations } from "next-intl";
import { ShieldAlertIcon } from "lucide-react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Link } from "@/i18n/navigation";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { DependencyMode, DependencyReport } from "@/modules/shared/entities/hierarchy";

/** What a screen needs to run the dependency check and explain the answer. */
export interface DependencyGuard {
  /** GET route of the check without the mode, e.g. `/api/administration/locations/12/dependencies`. */
  endpoint: string;
  title: string;
  description: string;
  /** The heading of one group of the report, e.g. "Locations inside it". */
  kindLabel: (kind: string, total: number) => string;
}

/** Asks the server what still depends on a record. Throws the server's `ActionError` (or NETWORK) when it cannot be read. */
export async function fetchDependencies(endpoint: string, mode: DependencyMode): Promise<DependencyReport> {
  const response = await fetch(`${endpoint}?${new URLSearchParams({ mode })}`);
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/**
 * Tells the user why a record cannot be turned off or deleted yet: the records that depend on it, grouped by kind, each a
 * link when this app has a page for it. It only informs; the way forward is to open those records and deal with them.
 */
export function DependencyDialog({ open, onOpenChange, guard, report }: { open: boolean; onOpenChange: (open: boolean) => void; guard: DependencyGuard; report: DependencyReport | null }) {
  const t = useTranslations("fhirForm.dependencies");

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <ShieldAlertIcon />
          </AlertDialogMedia>
          <AlertDialogTitle>{guard.title}</AlertDialogTitle>
          <AlertDialogDescription>{guard.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex max-h-72 flex-col gap-4 overflow-y-auto text-sm">
          {report?.groups.map((group) => (
            <section key={group.kind} aria-label={guard.kindLabel(group.kind, group.total)} className="space-y-1.5">
              <h3 className="font-medium">{guard.kindLabel(group.kind, group.total)}</h3>
              <ul className="flex flex-col gap-1 text-muted-foreground">
                {group.items.map((item) => (
                  <li key={item.id}>{item.href ? <Link href={item.href} className="text-foreground underline underline-offset-4 hover:text-primary">{item.name}</Link> : item.name}</li>
                ))}
                {group.total > group.items.length ? <li>{t("andMore", { count: group.total - group.items.length })}</li> : null}
              </ul>
            </section>
          ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("close")}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
