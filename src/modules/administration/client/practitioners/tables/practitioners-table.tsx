"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { practitionersQueryConfig, type PractitionerRow } from "../../../entities/practitioner";
import type { deletePractitionerAction } from "../../../server/actions/practitioners";
import { usePractitionerColumns } from "./practitioner-columns";
import type { PractitionerRowPermissions } from "./practitioner-row-actions";

const getRowId = (row: PractitionerRow) => row.id;

/** Server-side table: the server returned ONE page already filtered and sorted by the FHIR server; the URL holds the query. */
export function PractitionersTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: { rows: PractitionerRow[]; rowCount: number; deleteAction: typeof deletePractitionerAction } & PractitionerRowPermissions) {
  const t = useTranslations("administration.practitioners");
  const columns = usePractitionerColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: practitionersQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={practitionersQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
