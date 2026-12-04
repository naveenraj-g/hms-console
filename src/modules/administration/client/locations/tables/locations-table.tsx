"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { locationsQueryConfig, type LocationRow } from "../../../entities/location";
import type { deleteLocationAction } from "../../../server/actions/delete-location.action";
import { useLocationColumns } from "./location-columns";
import type { LocationRowPermissions } from "./location-row-actions";

const getRowId = (row: LocationRow) => row.id;

/** Server-side table: the server returned ONE page already filtered and sorted by the FHIR server; the URL holds the query. */
export function LocationsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: { rows: LocationRow[]; rowCount: number; deleteAction: typeof deleteLocationAction } & LocationRowPermissions) {
  const t = useTranslations("administration.locations");
  const columns = useLocationColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: locationsQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      pageSizes={locationsQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
