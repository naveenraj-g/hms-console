"use client";

import { useState } from "react";
import { EyeIcon, MoreHorizontalIcon, PencilIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { QuickViewDrawer } from "@/modules/shared/client/quick-view";
import type { LifestyleEntry } from "@/modules/shared/entities/lifestyle";
import { EntryDetails } from "./entry-details";

/**
 * The "⋯" menu of one lifestyle entry, for the nurse and the doctor alike: Quick view (details, who recorded it, the FHIR
 * Observations) and, when `editHref` is given (the nurse, while the visit is open), Edit. `endpoint` answers
 * `{ entity, fhir, related }` for this entry.
 */
export function EntryActions({ endpoint, entry, editHref }: { endpoint: string; entry: LifestyleEntry; editHref?: string }) {
  const t = useTranslations("lifestyle");
  const rowActions = useTranslations("fhirForm.rowActions");
  const clock = useDateTime();
  const [viewOpen, setViewOpen] = useState(false);
  const taken = clock.dateTime(entry.recordedAt);

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("menu", { time: taken })} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => setViewOpen(true)}>
            <EyeIcon /> {rowActions("quickView")}
          </DropdownMenuItem>
          {editHref ? (
            <DropdownMenuItem render={<Link href={editHref} />}>
              <PencilIcon /> {t("edit")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* The drawer lives outside the menu, which unmounts its items when it closes. */}
      {viewOpen ? (
        <QuickViewDrawer<LifestyleEntry>
          open={viewOpen}
          onOpenChange={setViewOpen}
          endpoint={endpoint}
          title={t("view.title", { time: taken })}
          reference={t("view.entry", { id: entry.id })}
          render={(entity) => <EntryDetails entry={entity} />}
        />
      ) : null}
    </div>
  );
}
