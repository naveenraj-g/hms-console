"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import {
  chargeItemDefinitionsQueryConfig,
  type ChargeItemDefinitionRow,
} from "../../../entities/charge-item-definition";
import type { deleteChargeItemDefinitionAction } from "../../../server/actions/charge-item-definitions";
import { useChargeItemDefinitionColumns } from "./charge-item-definition-columns";
import type { ChargeItemDefinitionRowPermissions } from "./charge-item-definition-row-actions";

const getRowId = (row: ChargeItemDefinitionRow) => row.id;

/** Server-side table for ChargeItemDefinitions. */
export function ChargeItemDefinitionsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: {
  rows: ChargeItemDefinitionRow[];
  rowCount: number;
  deleteAction: typeof deleteChargeItemDefinitionAction;
} & ChargeItemDefinitionRowPermissions) {
  const t = useTranslations("administration.chargeItemDefinitions");
  const columns = useChargeItemDefinitionColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: chargeItemDefinitionsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={chargeItemDefinitionsQueryConfig.pageSizes}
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

