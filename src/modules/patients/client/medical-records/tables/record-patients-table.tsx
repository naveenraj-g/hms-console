"use client";

import { useCallback } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { patientsQueryConfig, type PatientRow } from "../../../entities/patient";
import { medicalRecordPaths } from "../../../entities/paths";
import { usePatientColumns } from "../../patients/tables/patient-columns";

const getRowId = (row: PatientRow) => row.id;

/**
 * The way into medical records: the patient list, where a patient opens their records. Looking up a patient here is
 * not managing them, so there is no edit or delete (that is the Patients page).
 */
export function RecordPatientsTable({ rows, rowCount }: { rows: PatientRow[]; rowCount: number }) {
  const t = useTranslations("patients.medicalRecords");
  const tp = useTranslations("patients.patients");
  const renderActions = useCallback(
    (row: PatientRow) => (
      <Link href={medicalRecordPaths.patient(row.id)} aria-label={t("openRecordsLabel", { name: row.name })} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "whitespace-nowrap")}>
        {t("openRecords")}
        <ChevronRightIcon className="size-4" aria-hidden="true" />
      </Link>
    ),
    [t],
  );
  const columns = usePatientColumns(medicalRecordPaths.patient, renderActions);
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: patientsQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={tp("title")}
      isPending={isPending}
      grid
      pageSizes={patientsQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={tp("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
