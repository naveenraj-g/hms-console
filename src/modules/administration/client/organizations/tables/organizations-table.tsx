"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { organizationsQueryConfig, type OrganizationRow } from "../../../entities/organization";
import type { deleteOrganizationAction } from "../../../server/actions/delete-organization.action";
import { useOrganizationColumns } from "./organization-columns";
import type { OrganizationRowPermissions } from "./organization-row-actions";

const getRowId = (row: OrganizationRow) => row.id;

/**
 * Server-side table: the server returned ONE page already filtered and sorted by the FHIR server, and the
 * URL holds the query (page, size, sort, search, status filter).
 */
export function OrganizationsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: { rows: OrganizationRow[]; rowCount: number; deleteAction: typeof deleteOrganizationAction } & OrganizationRowPermissions) {
  const t = useTranslations("administration.organizations");
  const columns = useOrganizationColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: organizationsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      pageSizes={organizationsQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
