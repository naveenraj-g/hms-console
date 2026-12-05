"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { practitionerRolesQueryConfig, type PractitionerRoleRow } from "../../../entities/practitioner-role";
import type { deletePractitionerRoleAction } from "../../../server/actions/practitioner-roles";
import { usePractitionerRoleColumns } from "./practitioner-role-columns";
import type { PractitionerRoleRowPermissions } from "./practitioner-role-row-actions";

const getRowId = (row: PractitionerRoleRow) => row.id;

/** Server-side table: the server returned ONE page already filtered and sorted by the FHIR server; the URL holds the query. */
export function PractitionerRolesTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: { rows: PractitionerRoleRow[]; rowCount: number; deleteAction: typeof deletePractitionerRoleAction } & PractitionerRoleRowPermissions) {
  const t = useTranslations("administration.practitionerRoles");
  const columns = usePractitionerRoleColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: practitionerRolesQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={practitionerRolesQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} search={false} isPending={isPending} onReset={reset} />}
    />
  );
}
