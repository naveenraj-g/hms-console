"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTableColumnHeader, createDataTableColumnHelper } from "@/modules/shared/client/table";
import type { DeviceDefinitionRow } from "../../../entities/device-definition";
import type { deleteDeviceDefinitionAction } from "../../../server/actions/device-definitions";
import {
  DeviceDefinitionRowActions,
  type DeviceDefinitionRowPermissions,
} from "./device-definition-row-actions";

const helper = createDataTableColumnHelper<DeviceDefinitionRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function useDeviceDefinitionColumns(
  deleteAction: typeof deleteDeviceDefinitionAction,
  permissions: DeviceDefinitionRowPermissions,
) {
  const t = useTranslations("administration.deviceDefinitions");
  const { canUpdate, canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: t("columns.name"),
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          enableSorting: false,
          meta: { label: t("columns.name"), card: "title" },
        }),
        helper.accessor("type", {
          header: t("columns.type"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.type") },
        }),
        helper.accessor("manufacturer", {
          header: t("columns.manufacturer"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.manufacturer") },
        }),
        helper.accessor("modelNumber", {
          header: t("columns.modelNumber"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.modelNumber") },
        }),
        helper.accessor("capabilityCount", {
          header: t("columns.capabilities"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.capabilities") },
        }),
        helper.accessor("lastUpdated", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.updated")} />,
          cell: (info) => <UpdatedAt iso={info.getValue()} />,
          meta: { label: t("columns.updated") },
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <DeviceDefinitionRowActions
              row={info.row.original}
              canUpdate={canUpdate}
              canDelete={canDelete}
              deleteAction={deleteAction}
            />
          ),
          enableSorting: false,
          meta: { label: t("columns.actions") },
        }),
      ]),
    [t, deleteAction, canUpdate, canDelete],
  );
}
