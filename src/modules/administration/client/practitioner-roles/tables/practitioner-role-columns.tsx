"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { DataTableColumnHeader, createDataTableColumnHelper, multiSelectFilterFn } from "@/modules/shared/client/table";
import { ACTIVE_FILTER_VALUES } from "../../../entities/practitioner";
import type { PractitionerRoleRow } from "../../../entities/practitioner-role";
import type { deletePractitionerRoleAction } from "../../../server/actions/practitioner-roles";
import { PractitionerRoleRowActions, type PractitionerRoleRowPermissions } from "./practitioner-role-row-actions";

const helper = createDataTableColumnHelper<PractitionerRoleRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised (TanStack Table needs a stable array). */
export function usePractitionerRoleColumns(deleteAction: typeof deletePractitionerRoleAction, permissions: PractitionerRoleRowPermissions) {
  const t = useTranslations("administration.practitionerRoles");
  const { canUpdate, canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("practitioner", { header: t("columns.practitioner"), cell: (info) => <span className="font-medium">{info.getValue() || dash}</span>, enableSorting: false, meta: { label: t("columns.practitioner") } }),
        helper.accessor("organization", { header: t("columns.organization"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.organization") } }),
        helper.accessor("role", { header: t("columns.role"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.role") } }),
        helper.accessor("specialty", { header: t("columns.specialty"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.specialty") } }),
        helper.accessor("active", {
          header: t("columns.status"),
          cell: (info) => <Badge variant={statusTone(info.getValue() ? "active" : "inactive")}>{info.getValue() ? t("status.active") : t("status.inactive")}</Badge>,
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
        // Only people who may edit or delete get the column.
        ...(canUpdate || canDelete
          ? [
              helper.display({
                id: "actions",
                header: () => <span className="sr-only">{t("columns.actions")}</span>,
                cell: (info) => <PractitionerRoleRowActions row={info.row.original} canUpdate={canUpdate} canDelete={canDelete} deleteAction={deleteAction} />,
                enableSorting: false,
                meta: { label: t("columns.actions") },
              }),
            ]
          : []),
      ]),
    [t, deleteAction, canUpdate, canDelete],
  );
}
