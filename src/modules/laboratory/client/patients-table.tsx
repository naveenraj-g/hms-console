"use client";

import { useMemo } from "react";
import { ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, useServerDataTable } from "@/modules/shared/client/table";
import { labPatientsQueryConfig, type LabPatient } from "../entities/lab-patient";
import { laboratoryPaths } from "../entities/paths";

const helper = createDataTableColumnHelper<LabPatient>();
const getRowId = (row: LabPatient) => row.id;
const dash = <span className="text-muted-foreground">-</span>;

/** Every patient of the clinic, searchable by name or ID. Choosing one opens that patient's orders at this desk. */
export function LabPatientsTable({ rows, rowCount, discipline }: { rows: LabPatient[]; rowCount: number; discipline: Discipline }) {
  const t = useTranslations("laboratory.patients");
  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
          cell: (info) => (
            <Link href={laboratoryPaths.patient(discipline, info.row.original.id)} className="font-medium underline-offset-4 hover:underline">
              {info.getValue()}
            </Link>
          ),
          meta: { label: t("columns.name") },
        }),
        helper.accessor("identifier", { header: t("columns.identifier"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.identifier") } }),
        helper.accessor("gender", { header: t("columns.gender"), cell: (info) => (info.getValue() ? humanizeCode(info.getValue()) : dash), enableSorting: false, meta: { label: t("columns.gender") } }),
        helper.accessor("age", { header: t("columns.age"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.age") } }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <Link
              href={laboratoryPaths.patient(discipline, info.row.original.id)}
              aria-label={t("openLabel", { name: info.row.original.name })}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {t("open")}
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Link>
          ),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" },
        }),
      ]),
    [t, discipline],
  );
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: labPatientsQueryConfig, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      isPending={isPending}
      grid
      pageSizes={labPatientsQueryConfig.pageSizes}
      toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
    />
  );
}
