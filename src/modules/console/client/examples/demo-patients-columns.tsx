"use client";

import { CopyIcon } from "lucide-react";
import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  DataTableColumnHeader,
  DataTableRowActions,
  createDataTableColumnHelper,
  createSelectionColumn,
  multiSelectFilterFn,
} from "@/modules/shared/client/table";
import {
  demoDepartments,
  demoStatuses,
  type DemoPatient,
  type DemoStatus,
} from "@/modules/console/entities/demo-patients";

const helper = createDataTableColumnHelper<DemoPatient>();

const STATUS_VARIANT: Record<DemoStatus, "default" | "secondary" | "outline" | "destructive"> = {
  scheduled: "secondary",
  inProgress: "default",
  completed: "outline",
  cancelled: "destructive",
};

function VisitDate({ iso }: { iso: string }) {
  const format = useFormatter();
  return <time dateTime={iso}>{format.dateTime(new Date(iso), { dateStyle: "medium", timeZone: "UTC" })}</time>;
}

function PatientActions({ patient }: { patient: DemoPatient }) {
  const t = useTranslations("table.demo");
  return (
    <DataTableRowActions
      actions={[{ label: t("copyId"), icon: CopyIcon, onSelect: () => navigator.clipboard.writeText(patient.mrn) }]}
    />
  );
}

/**
 * Columns need translated labels, so they are built inside a hook and memoised: `t` only changes
 * with the language, so the array is stable between renders (TanStack Table needs that).
 */
export function useDemoPatientColumns({ selectable = false }: { selectable?: boolean } = {}) {
  const t = useTranslations("table.demo");

  return useMemo(() => {
    const data = [
      helper.accessor("mrn", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.mrn")} />,
        cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span>,
        meta: { label: t("columns.mrn") },
      }),
      helper.accessor("name", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
        meta: { label: t("columns.name") },
      }),
      helper.accessor("department", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.department")} />,
        cell: (info) => t(`departments.${info.getValue()}`),
        filterFn: multiSelectFilterFn,
        meta: {
          label: t("columns.department"),
          filter: {
            variant: "multiSelect",
            display: "count", // many options: show how many are chosen, not the names
            options: demoDepartments.map((value) => ({ value, label: t(`departments.${value}`) })),
          },
        },
      }),
      helper.accessor("doctor", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.doctor")} />,
        meta: { label: t("columns.doctor") },
      }),
      helper.accessor("status", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.status")} />,
        cell: (info) => <Badge variant={STATUS_VARIANT[info.getValue()]}>{t(`status.${info.getValue()}`)}</Badge>,
        filterFn: multiSelectFilterFn,
        meta: {
          label: t("columns.status"),
          filter: {
            variant: "multiSelect",
            options: demoStatuses.map((value) => ({ value, label: t(`status.${value}`) })),
          },
        },
      }),
      helper.accessor("lastVisit", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.visit")} />,
        cell: (info) => <VisitDate iso={info.getValue()} />,
        meta: { label: t("columns.visit") },
      }),
      helper.display({
        id: "actions",
        cell: ({ row }) => <PatientActions patient={row.original} />,
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-10", headerClassName: "w-10" },
      }),
    ];

    return helper.columns(selectable ? [createSelectionColumn<DemoPatient>(), ...data] : data);
  }, [t, selectable]);
}
