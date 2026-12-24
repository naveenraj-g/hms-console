"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import {
  DataTableColumnHeader,
  createDataTableColumnHelper,
  multiSelectFilterFn,
} from "@/modules/shared/client/table";
import {
  OBSERVATION_DATA_TYPES,
  type ObservationDefinitionRow,
} from "../../../entities/observation-definition";
import type { deleteObservationDefinitionAction } from "../../../server/actions/observation-definitions";
import {
  ObservationDefinitionRowActions,
  type ObservationDefinitionRowPermissions,
} from "./observation-definition-row-actions";

const helper = createDataTableColumnHelper<ObservationDefinitionRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function useObservationDefinitionColumns(
  deleteAction: typeof deleteObservationDefinitionAction,
  permissions: ObservationDefinitionRowPermissions,
) {
  const t = useTranslations("administration.observationDefinitions");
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
        helper.accessor("code", {
          header: t("columns.code"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.code") },
        }),
        helper.accessor("category", {
          header: t("columns.category"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.category") },
        }),
        helper.accessor("dataTypes", {
          id: "dataType",
          header: t("columns.dataType"),
          cell: (info) =>
            info.getValue() ? (
              <div className="flex flex-wrap gap-1">
                {info
                  .getValue()
                  .split(", ")
                  .filter(Boolean)
                  .map((dt) => (
                    <Badge key={dt} variant="secondary">
                      {dt}
                    </Badge>
                  ))}
              </div>
            ) : (
              dash
            ),
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.dataType"),
            filter: {
              variant: "multiSelect",
              display: "count",
              options: OBSERVATION_DATA_TYPES.map((value) => ({ value, label: value })),
            },
          },
        }),
        helper.accessor("unit", {
          header: t("columns.unit"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.unit") },
        }),
        helper.accessor("intervalCount", {
          header: t("columns.intervals"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.intervals") },
        }),
        helper.accessor("lastUpdated", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.updated")} />,
          cell: (info) => <UpdatedAt iso={info.getValue()} />,
          meta: { label: t("columns.updated") },
        }),
        ...(canUpdate || canDelete
          ? [
              helper.display({
                id: "actions",
                header: () => <span className="sr-only">{t("columns.actions")}</span>,
                cell: (info) => (
                  <ObservationDefinitionRowActions
                    row={info.row.original}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    deleteAction={deleteAction}
                  />
                ),
                enableSorting: false,
                meta: { label: t("columns.actions") },
              }),
            ]
          : []),
      ]),
    [t, deleteAction, canUpdate, canDelete],
  );
}
