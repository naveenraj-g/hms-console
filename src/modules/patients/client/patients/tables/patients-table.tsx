"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { patientsQueryConfig, type PatientRow } from "../../../entities/patient";
import type { AccountActions } from "@/modules/shared/client/accounts";
import { patientPathsIn, type PatientArea } from "../../../entities/paths";
import type { deletePatientAction } from "../../../server/actions/patients";
import { usePatientColumns } from "./patient-columns";
import { PatientRowActions, type PatientRowPermissions } from "./patient-row-actions";

const getRowId = (row: PatientRow) => row.id;

/** Server-side table: the server returned ONE page already filtered and sorted by the FHIR server; the URL holds the query. */
export function PatientsTable({
  rows,
  rowCount,
  deleteAction,
  canUpdate,
  canDelete,
  canBook,
  area = "frontOffice",
  account,
}: { rows: PatientRow[]; rowCount: number; deleteAction: typeof deletePatientAction; area?: PatientArea; account?: AccountActions } & PatientRowPermissions) {
  const t = useTranslations("patients.patients");
  const renderActions = useCallback(
    (row: PatientRow) => <PatientRowActions row={row} canUpdate={canUpdate} canDelete={canDelete} canBook={canBook} area={area} account={account} deleteAction={deleteAction} />,
    [canUpdate, canDelete, canBook, area, account, deleteAction],
  );
  const columns = usePatientColumns(patientPathsIn[area].view, renderActions);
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
