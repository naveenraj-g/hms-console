"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { DataTableColumnHeader, createDataTableColumnHelper, multiSelectFilterFn } from "@/modules/shared/client/table";
import { LOCATION_STATUSES, type LocationRow } from "../../../entities/location";
import type { deleteLocationAction } from "../../../server/actions/locations";
import { LocationRowActions, type LocationRowPermissions } from "./location-row-actions";

const helper = createDataTableColumnHelper<LocationRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised (TanStack Table needs a stable array). */
export function useLocationColumns(deleteAction: typeof deleteLocationAction, permissions: LocationRowPermissions) {
  const t = useTranslations("administration.locations");
  const { canUpdate, canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.name") },
        }),
        helper.accessor("physicalType", {
          header: t("columns.physicalType"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.physicalType") },
        }),
        helper.accessor("city", { header: t("columns.city"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.city") } }),
        helper.accessor("phone", { header: t("columns.phone"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.phone") } }),
        helper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => {
            const status = info.getValue();
            return <Badge variant={statusTone(status)}>{(LOCATION_STATUSES as readonly string[]).includes(status) ? t(`status.${status as (typeof LOCATION_STATUSES)[number]}`) : status}</Badge>;
          },
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.status"),
            filter: { variant: "multiSelect", options: LOCATION_STATUSES.map((value) => ({ value, label: t(`status.${value}`) })) },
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
                cell: (info) => <LocationRowActions row={info.row.original} canUpdate={canUpdate} canDelete={canDelete} deleteAction={deleteAction} />,
                enableSorting: false,
                meta: { label: t("columns.actions") },
              }),
            ]
          : []),
      ]),
    [t, deleteAction, canUpdate, canDelete],
  );
}
