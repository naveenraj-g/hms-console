"use client";

import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { DataTableColumnHeader, createDataTableColumnHelper, multiSelectFilterFn } from "@/modules/shared/client/table";
import { patientPaths } from "../../../entities/paths";
import { ACTIVE_FILTER_VALUES, GENDERS, type PatientRow } from "../../../entities/patient";
import type { deletePatientAction } from "../../../server/actions/patients";
import { PatientRowActions, type PatientRowPermissions } from "./patient-row-actions";

const helper = createDataTableColumnHelper<PatientRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const format = useFormatter();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{format.dateTime(new Date(iso), { dateStyle: "medium", timeZone: "UTC" })}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised (TanStack Table needs a stable array). */
export function usePatientColumns(deleteAction: typeof deletePatientAction, permissions: PatientRowPermissions) {
  const t = useTranslations("patients.patients");
  const { canUpdate, canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
          // The name opens the patient's page, where the records are.
          cell: (info) => (
            <Link href={patientPaths.view(info.row.original.id)} className="font-medium underline-offset-4 hover:underline">
              {info.getValue()}
            </Link>
          ),
          meta: { label: t("columns.name") },
        }),
        helper.accessor("identifier", { header: t("columns.identifier"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.identifier") } }),
        helper.accessor("gender", {
          header: t("columns.gender"),
          cell: (info) => ((GENDERS as readonly string[]).includes(info.getValue()) ? t(`gender.${info.getValue() as (typeof GENDERS)[number]}`) : dash),
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: { label: t("columns.gender"), card: "field", filter: { variant: "multiSelect", options: GENDERS.map((value) => ({ value, label: t(`gender.${value}`) })) } },
        }),
        helper.accessor("birthDate", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.birthDate")} />,
          cell: (info) => info.getValue() || dash,
          meta: { label: t("columns.birthDate") },
        }),
        helper.accessor("phone", { header: t("columns.phone"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.phone") } }),
        helper.accessor("active", {
          header: t("columns.status"),
          cell: (info) => (
            <span className="flex flex-wrap gap-1">
              <Badge variant={info.getValue() ? "default" : "secondary"}>{info.getValue() ? t("status.active") : t("status.inactive")}</Badge>
              {info.row.original.deceased ? <Badge variant="outline">{t("status.deceased")}</Badge> : null}
            </span>
          ),
          enableSorting: false,
          // The URL holds "true" / "false"; the filter compares the boolean as text.
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.status"),
            filter: { variant: "multiSelect", options: ACTIVE_FILTER_VALUES.map((value) => ({ value, label: t(value === "true" ? "status.active" : "status.inactive") })) },
          },
        }),
        helper.accessor("lastUpdated", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.updated")} />,
          cell: (info) => <UpdatedAt iso={info.getValue()} />,
          meta: { label: t("columns.updated") },
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => <PatientRowActions row={info.row.original} canUpdate={canUpdate} canDelete={canDelete} deleteAction={deleteAction} />,
          enableSorting: false,
          meta: { label: t("columns.actions") },
        }),
      ]),
    [t, deleteAction, canUpdate, canDelete],
  );
}
