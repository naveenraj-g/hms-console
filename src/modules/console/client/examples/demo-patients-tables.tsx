"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
  DataTable,
  DataTableToolbar,
  useDataTable,
  useServerDataTable,
} from "@/modules/shared/client/table";
import type { TableQuery } from "@/modules/shared/entities/table/search-params";
import { demoPatientsQueryConfig, type DemoPatient } from "@/modules/console/entities/demo-patients";
import { useDemoPatientColumns } from "./demo-patients-columns";

const getRowId = (row: DemoPatient) => row.id;

/** Server-side: the server returned ONE page; the URL holds the query. */
export function DemoPatientsServerTable({
  rows,
  rowCount,
  query,
}: {
  rows: DemoPatient[];
  rowCount: number;
  query: TableQuery;
}) {
  const t = useTranslations("table.demo");
  const columns = useDemoPatientColumns();
  const { table, isPending, reset } = useServerDataTable({
    columns,
    data: rows,
    rowCount,
    query,
    config: demoPatientsQueryConfig,
    getRowId,
  });

  return (
    <DataTable
      table={table}
      label={t("serverTitle")}
      isPending={isPending}
      pageSizes={demoPatientsQueryConfig.pageSizes}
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

/** Client-side: every row is already in the browser. */
export function DemoPatientsClientTable({ rows, limit }: { rows: DemoPatient[]; limit: number }) {
  const t = useTranslations("table.demo");
  const columns = useDemoPatientColumns({ selectable: true });
  // `data` must keep its identity between renders, otherwise the table rebuilds every time.
  const data = useMemo(() => rows.slice(0, limit), [rows, limit]);
  const table = useDataTable({
    columns,
    data,
    getRowId,
    enableRowSelection: true,
    initialSorting: [{ id: "lastVisit", desc: true }],
  });

  return (
    <DataTable
      table={table}
      label={t("clientTitle")}
      pageSizes={demoPatientsQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />}
    />
  );
}
