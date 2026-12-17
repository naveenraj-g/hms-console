"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { DataTableColumnHeader, createDataTableColumnHelper, multiSelectFilterFn } from "@/modules/shared/client/table";
import { ACTIVE_FILTER_VALUES, GENDERS, type PractitionerRow } from "../../../entities/practitioner";
import type { deletePractitionerAction } from "../../../server/actions/practitioners";
import { PractitionerRowActions, type PractitionerRowPermissions } from "./practitioner-row-actions";

const helper = createDataTableColumnHelper<PractitionerRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised (TanStack Table needs a stable array). */
export function usePractitionerColumns(deleteAction: typeof deletePractitionerAction, permissions: PractitionerRowPermissions) {
  const t = useTranslations("administration.practitioners");
  const { canUpdate, canDelete, account } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.name") },
        }),
        helper.accessor("gender", {
          header: t("columns.gender"),
          cell: (info) => ((GENDERS as readonly string[]).includes(info.getValue()) ? t(`gender.${info.getValue() as (typeof GENDERS)[number]}`) : dash),
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: { label: t("columns.gender"), card: "field", filter: { variant: "multiSelect", options: GENDERS.map((value) => ({ value, label: t(`gender.${value}`) })) } },
        }),
        helper.accessor("phone", { header: t("columns.phone"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.phone") } }),
        helper.accessor("email", { header: t("columns.email"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.email") } }),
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
        ...(canUpdate || canDelete || account
          ? [
              helper.display({
                id: "actions",
                header: () => <span className="sr-only">{t("columns.actions")}</span>,
                cell: (info) => <PractitionerRowActions row={info.row.original} canUpdate={canUpdate} canDelete={canDelete} account={account} deleteAction={deleteAction} />,
                enableSorting: false,
                meta: { label: t("columns.actions") },
              }),
            ]
          : []),
      ]),
    [t, deleteAction, canUpdate, canDelete, account],
  );
}
