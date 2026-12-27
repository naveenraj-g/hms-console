"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { careTeamsQueryConfig, type CareTeamRow } from "../../../entities/care-team";
import { useCareTeamColumns } from "./care-team-columns";

const getRowId = (row: CareTeamRow) => row.id;

/** Server-side table for care teams (table and grid layouts). */
export function CareTeamsTable({ rows, rowCount }: { rows: CareTeamRow[]; rowCount: number }) {
  const t = useTranslations("administration.careTeams");
  const columns = useCareTeamColumns();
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
