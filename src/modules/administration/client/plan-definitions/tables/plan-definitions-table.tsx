"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { planDefinitionsQueryConfig, type PlanDefinitionRow } from "../../../entities/plan-definition";
import type { deletePlanDefinitionAction } from "../../../server/actions/plan-definitions";
import { usePlanDefinitionColumns } from "./plan-definition-columns";
import type { PlanDefinitionRowPermissions } from "./plan-definition-row-actions";

const getRowId = (row: PlanDefinitionRow) => row.id;

/** Server-side table for PlanDefinitions. */
export function PlanDefinitionsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: {
  rows: PlanDefinitionRow[];
  rowCount: number;
  deleteAction: typeof deletePlanDefinitionAction;
} & PlanDefinitionRowPermissions) {
  const t = useTranslations("administration.planDefinitions");
  const columns = usePlanDefinitionColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: planDefinitionsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={planDefinitionsQueryConfig.pageSizes}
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
