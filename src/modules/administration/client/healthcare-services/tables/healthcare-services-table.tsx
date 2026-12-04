"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { healthcareServicesQueryConfig, type HealthcareServiceRow } from "../../../entities/healthcare-service";
import type { deleteHealthcareServiceAction } from "../../../server/actions/delete-healthcare-service.action";
import { useHealthcareServiceColumns } from "./healthcare-service-columns";
import type { HealthcareServiceRowPermissions } from "./healthcare-service-row-actions";

const getRowId = (row: HealthcareServiceRow) => row.id;

/** Server-side table: the server returned ONE page already filtered and sorted by the FHIR server; the URL holds the query. */
export function HealthcareServicesTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: { rows: HealthcareServiceRow[]; rowCount: number; deleteAction: typeof deleteHealthcareServiceAction } & HealthcareServiceRowPermissions) {
  const t = useTranslations("administration.healthcareServices");
  const columns = useHealthcareServiceColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: healthcareServicesQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      pageSizes={healthcareServicesQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
