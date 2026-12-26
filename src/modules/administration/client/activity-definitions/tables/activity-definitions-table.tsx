"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import {
  activityDefinitionsQueryConfig,
  type ActivityDefinitionRow,
} from "../../../entities/activity-definition";
import type { deleteActivityDefinitionAction } from "../../../server/actions/activity-definitions";
import { useActivityDefinitionColumns } from "./activity-definition-columns";
import type { ActivityDefinitionRowPermissions } from "./activity-definition-row-actions";

const getRowId = (row: ActivityDefinitionRow) => row.id;

/** Server-side table for ActivityDefinitions. */
export function ActivityDefinitionsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: {
  rows: ActivityDefinitionRow[];
  rowCount: number;
  deleteAction: typeof deleteActivityDefinitionAction;
} & ActivityDefinitionRowPermissions) {
  const t = useTranslations("administration.activityDefinitions");
  const columns = useActivityDefinitionColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: activityDefinitionsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={activityDefinitionsQueryConfig.pageSizes}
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
