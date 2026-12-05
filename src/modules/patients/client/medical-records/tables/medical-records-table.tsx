"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { documentReferencesQueryConfig, type DocumentReferenceRow } from "../../../entities/document-reference";
import type { deleteDocumentReferenceAction } from "../../../server/actions/document-references";
import { useMedicalRecordColumns } from "./medical-record-columns";
import type { MedicalRecordRowPermissions } from "./medical-record-row-actions";

const getRowId = (row: DocumentReferenceRow) => row.id;

/**
 * Server-side table of medical records: the server returned ONE page already filtered and sorted; the URL holds
 * the query. `showPatient` adds the patient column (all records); on one patient's page it is left out.
 */
export function MedicalRecordsTable({
  rows,
  rowCount,
  deleteAction,
  showPatient,
  ...permissions
}: { rows: DocumentReferenceRow[]; rowCount: number; deleteAction: typeof deleteDocumentReferenceAction; showPatient: boolean } & MedicalRecordRowPermissions) {
  const t = useTranslations("patients.medicalRecords");
  const columns = useMedicalRecordColumns(deleteAction, permissions, showPatient);
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: documentReferencesQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={documentReferencesQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
