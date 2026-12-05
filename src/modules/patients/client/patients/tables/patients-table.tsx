"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { patientsQueryConfig, type PatientRow } from "../../../entities/patient";
import type { deletePatientAction } from "../../../server/actions/patients";
import { usePatientColumns } from "./patient-columns";
import type { PatientRowPermissions } from "./patient-row-actions";

const getRowId = (row: PatientRow) => row.id;

/** Server-side table: the server returned ONE page already filtered and sorted by the FHIR server; the URL holds the query. */
export function PatientsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: { rows: PatientRow[]; rowCount: number; deleteAction: typeof deletePatientAction } & PatientRowPermissions) {
  const t = useTranslations("patients.patients");
  const columns = usePatientColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: patientsQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={patientsQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
