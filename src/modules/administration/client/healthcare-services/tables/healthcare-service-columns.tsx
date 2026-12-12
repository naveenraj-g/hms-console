"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { DataTableColumnHeader, createDataTableColumnHelper, multiSelectFilterFn } from "@/modules/shared/client/table";
import { SERVICE_ACTIVE_VALUES, type HealthcareServiceRow } from "../../../entities/healthcare-service";
import type { deleteHealthcareServiceAction } from "../../../server/actions/healthcare-services";
import { HealthcareServiceRowActions, type HealthcareServiceRowPermissions } from "./healthcare-service-row-actions";

const helper = createDataTableColumnHelper<HealthcareServiceRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised (TanStack Table needs a stable array). */
export function useHealthcareServiceColumns(deleteAction: typeof deleteHealthcareServiceAction, permissions: HealthcareServiceRowPermissions) {
  const t = useTranslations("administration.healthcareServices");
  const { canUpdate, canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.name") },
        }),
        helper.accessor("category", { header: t("columns.category"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.category") } }),
        helper.accessor("specialty", { header: t("columns.specialty"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.specialty") } }),
        helper.accessor("providedBy", { header: t("columns.providedBy"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.providedBy") } }),
        helper.accessor("appointmentRequired", {
          header: t("columns.appointment"),
          cell: (info) => (info.getValue() ? t("appointment.required") : t("appointment.walkIn")),
          enableSorting: false,
          meta: { label: t("columns.appointment") },
        }),
        helper.accessor("active", {
          header: t("columns.status"),
          cell: (info) => <Badge variant={statusTone(info.getValue() ? "active" : "inactive")}>{info.getValue() ? t("status.active") : t("status.inactive")}</Badge>,
          enableSorting: false,
          // The URL holds "true" / "false"; the filter compares the boolean as text.
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.status"),
            filter: { variant: "multiSelect", options: SERVICE_ACTIVE_VALUES.map((value) => ({ value, label: t(value === "true" ? "status.active" : "status.inactive") })) },
          },
        }),
        helper.accessor("lastUpdated", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.updated")} />,
          cell: (info) => <UpdatedAt iso={info.getValue()} />,
          meta: { label: t("columns.updated") },
        }),
        // Only people who may edit or delete get the column.
        ...(canUpdate || canDelete
          ? [
              helper.display({
                id: "actions",
                header: () => <span className="sr-only">{t("columns.actions")}</span>,
                cell: (info) => <HealthcareServiceRowActions row={info.row.original} canUpdate={canUpdate} canDelete={canDelete} deleteAction={deleteAction} />,
                enableSorting: false,
                meta: { label: t("columns.actions") },
              }),
            ]
          : []),
      ]),
    [t, deleteAction, canUpdate, canDelete],
  );
}
