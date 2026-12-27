"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { EyeIcon, MoreHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { QuickViewDrawer } from "@/modules/shared/client/quick-view";
import type { CareTeam, CareTeamRow } from "../../../entities/care-team";
import { CareTeamDetails } from "./care-team-details";

/**
 * The "⋯" menu of one care team row: Quick view only for now. When edit and delete are built, switch this to
 * `EntityRowActions` (see the specimen definitions' row actions) and pass `editHref`, `canDelete`, `action`, `labels`.
 */
export function CareTeamRowActions({ row }: { row: CareTeamRow }) {
  const t = useTranslations("fhirForm.rowActions");
  const [open, setOpen] = useState(false);

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("menu", { name: row.name })} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => setOpen(true)}>
            <EyeIcon /> {t("quickView")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <QuickViewDrawer
        open={open}
        onOpenChange={setOpen}
        endpoint={`/api/administration/care-teams/${row.id}`}
        title={row.name}
        reference={`CareTeam/${row.id}`}
        render={(entity: CareTeam) => <CareTeamDetails careTeam={entity} />}
      />
    </div>
  );
}
