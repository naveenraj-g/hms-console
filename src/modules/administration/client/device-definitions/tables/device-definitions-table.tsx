"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { deviceDefinitionsQueryConfig, type DeviceDefinitionRow } from "../../../entities/device-definition";
import type { deleteDeviceDefinitionAction } from "../../../server/actions/device-definitions";
import { useDeviceDefinitionColumns } from "./device-definition-columns";
import type { DeviceDefinitionRowPermissions } from "./device-definition-row-actions";

const getRowId = (row: DeviceDefinitionRow) => row.id;

/** Server-side table for DeviceDefinitions (table and grid layouts). */
export function DeviceDefinitionsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: {
  rows: DeviceDefinitionRow[];
  rowCount: number;
  deleteAction: typeof deleteDeviceDefinitionAction;
} & DeviceDefinitionRowPermissions) {
  const t = useTranslations("administration.deviceDefinitions");
  const columns = useDeviceDefinitionColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: deviceDefinitionsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={deviceDefinitionsQueryConfig.pageSizes}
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
