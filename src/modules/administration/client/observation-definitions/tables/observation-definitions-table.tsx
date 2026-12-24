"use client";

import { useTranslations } from "next-intl";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import {
  observationDefinitionsQueryConfig,
  type ObservationDefinitionRow,
} from "../../../entities/observation-definition";
import type { deleteObservationDefinitionAction } from "../../../server/actions/observation-definitions";
import { useObservationDefinitionColumns } from "./observation-definition-columns";
import type { ObservationDefinitionRowPermissions } from "./observation-definition-row-actions";

const getRowId = (row: ObservationDefinitionRow) => row.id;

/** Server-side table for ObservationDefinitions; URL holds page, sort, search and dataType filter. */
export function ObservationDefinitionsTable({
  rows,
  rowCount,
  deleteAction,
  ...permissions
}: {
  rows: ObservationDefinitionRow[];
  rowCount: number;
  deleteAction: typeof deleteObservationDefinitionAction;
} & ObservationDefinitionRowPermissions) {
  const t = useTranslations("administration.observationDefinitions");
  const columns = useObservationDefinitionColumns(deleteAction, permissions);
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    config: observationDefinitionsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={observationDefinitionsQueryConfig.pageSizes}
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
