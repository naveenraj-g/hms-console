"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { careTeamsQueryConfig, type CareTeamRow } from "../../../entities/care-team";
import type { deleteCareTeamAction } from "../../../server/actions/care-teams";
import { useCareTeamColumns } from "./care-team-columns";
import type { CareTeamRowPermissions } from "./care-team-row-actions";

const getRowId = (row: CareTeamRow) => row.id;

/** Server-side table for care teams (table and grid layouts). */
export function CareTeamsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: {
  rows: CareTeamRow[];
  rowCount: number;
  deleteAction: typeof deleteCareTeamAction;
} & CareTeamRowPermissions) {
  const t = useTranslations("administration.careTeams");
  const columns = useCareTeamColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: careTeamsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={careTeamsQueryConfig.pageSizes}
      toolbar={
        <DataTableToolbar
          table={table}
          searchPlaceholder={t("searchPlaceholder")}
          isPending={isPending}
          onReset={reset}
        />
      }
    />
  );
}
