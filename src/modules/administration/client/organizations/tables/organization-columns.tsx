"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  DataTableColumnHeader,
  createDataTableColumnHelper,
  multiSelectFilterFn,
} from "@/modules/shared/client/table";
import type { OrganizationRow } from "../../../entities/organization";
import type { deleteOrganizationAction } from "../../../server/actions/organizations";
import { OrganizationRowActions, type OrganizationRowPermissions } from "./organization-row-actions";

const helper = createDataTableColumnHelper<OrganizationRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

/**
 * Columns need translated labels, so they are built in a hook and memoised: `t` only changes with the
 * language, so the array is stable between renders (TanStack Table needs that).
 */
export function useOrganizationColumns(deleteAction: typeof deleteOrganizationAction, permissions: OrganizationRowPermissions) {
  const { canUpdate, canDelete } = permissions;
  const t = useTranslations("administration.organizations");

  return useMemo(
    () =>
      helper.columns([
      helper.accessor("name", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
        meta: { label: t("columns.name") },
      }),
      helper.accessor("phone", {
        header: t("columns.phone"),
        cell: (info) => info.getValue() || <span className="text-muted-foreground">-</span>,
        enableSorting: false,
        meta: { label: t("columns.phone") },
      }),
      helper.accessor("email", {
        header: t("columns.email"),
        cell: (info) => info.getValue() || <span className="text-muted-foreground">-</span>,
        enableSorting: false,
        meta: { label: t("columns.email") },
      }),
      helper.accessor("city", {
        header: t("columns.city"),
        cell: (info) => info.getValue() || <span className="text-muted-foreground">-</span>,
        enableSorting: false,
        meta: { label: t("columns.city") },
      }),
      helper.accessor((row) => String(row.active), {
        id: "active",
        header: t("columns.status"),
        cell: (info) => (
          <Badge variant={statusTone(info.getValue() === "true" ? "active" : "inactive")}>
            {t(info.getValue() === "true" ? "status.active" : "status.inactive")}
          </Badge>
        ),
        enableSorting: false,
        filterFn: multiSelectFilterFn,
        meta: {
          label: t("columns.status"),
          filter: {
            variant: "multiSelect",
            options: [
              { value: "true", label: t("status.active") },
              { value: "false", label: t("status.inactive") },
            ],
          },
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
              cell: (info) => <OrganizationRowActions row={info.row.original} canUpdate={canUpdate} canDelete={canDelete} deleteAction={deleteAction} />,
              enableSorting: false,
              meta: { label: t("columns.actions") },
            }),
          ]
        : []),
      ]),
    [t, deleteAction, canUpdate, canDelete],
  );
}
