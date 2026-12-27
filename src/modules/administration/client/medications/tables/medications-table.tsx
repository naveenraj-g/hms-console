"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { medicationsQueryConfig, type MedicationRow } from "../../../entities/medication";
import { useMedicationColumns } from "./medication-columns";

const getRowId = (row: MedicationRow) => row.id;

/** Server-side table for Medications (table and grid layouts). */
export function MedicationsTable({ rows, rowCount }: { rows: MedicationRow[]; rowCount: number }) {
  const t = useTranslations("administration.medications");
  const columns = useMedicationColumns();
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: medicationsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={medicationsQueryConfig.pageSizes}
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
