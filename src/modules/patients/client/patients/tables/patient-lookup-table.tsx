"use client";

import { useCallback } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { patientsQueryConfig, type PatientRow } from "../../../entities/patient";
import { usePatientColumns } from "./patient-columns";

const getRowId = (row: PatientRow) => row.id;

/**
 * The patient list as the way into something about a patient (their medical records, their appointments): choosing
 * one opens `<basePath>/<patient id>`. Looking a patient up is not managing them, so there is no edit or delete
 * (that is the Patients page).
 */
export function PatientLookupTable({ rows, rowCount, basePath, purpose }: { rows: PatientRow[]; rowCount: number; basePath: string; purpose: "records" | "appointments" }) {
  const t = useTranslations("patients.patients");
  const nameHref = useCallback((id: string) => `${basePath}/${id}`, [basePath]);
  const renderActions = useCallback(
    (row: PatientRow) => (
      <Link href={nameHref(row.id)} aria-label={t(`lookup.${purpose}.openLabel`, { name: row.name })} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "whitespace-nowrap")}>
        {t(`lookup.${purpose}.open`)}
        <ChevronRightIcon className="size-4" aria-hidden="true" />
      </Link>
    ),
    [t, nameHref, purpose],
  );
  const columns = usePatientColumns(nameHref, renderActions);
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
