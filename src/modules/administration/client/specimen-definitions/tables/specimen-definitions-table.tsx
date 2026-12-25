"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import {
  specimenDefinitionsQueryConfig,
  type SpecimenDefinitionRow,
} from "../../../entities/specimen-definition";
import type { deleteSpecimenDefinitionAction } from "../../../server/actions/specimen-definitions";
import { useSpecimenDefinitionColumns } from "./specimen-definition-columns";
import type { SpecimenDefinitionRowPermissions } from "./specimen-definition-row-actions";

const getRowId = (row: SpecimenDefinitionRow) => row.id;

/** Server-side table for SpecimenDefinitions. */
export function SpecimenDefinitionsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: {
  rows: SpecimenDefinitionRow[];
  rowCount: number;
  deleteAction: typeof deleteSpecimenDefinitionAction;
} & SpecimenDefinitionRowPermissions) {
  const t = useTranslations("administration.specimenDefinitions");
  const columns = useSpecimenDefinitionColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: specimenDefinitionsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={specimenDefinitionsQueryConfig.pageSizes}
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

