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
import { statusTone } from "@/modules/shared/entities/status-tone";
import { ACTIVITY_STATUSES, type ActivityDefinitionRow, type ActivityKind } from "../../../entities/activity-definition";
import type { deleteActivityDefinitionAction } from "../../../server/actions/activity-definitions";
import {
  ActivityDefinitionRowActions,
  type ActivityDefinitionRowPermissions,
} from "./activity-definition-row-actions";

const helper = createDataTableColumnHelper<ActivityDefinitionRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function useActivityDefinitionColumns(
  deleteAction: typeof deleteActivityDefinitionAction,
  permissions: ActivityDefinitionRowPermissions,
) {
  const t = useTranslations("administration.activityDefinitions");
  const { canUpdate, canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("title", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.title")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.title"), card: "title" },
        }),
        helper.accessor("code", {
          header: t("columns.code"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.code") },
        }),
        helper.accessor("kind", {
          header: t("columns.kind"),
          cell: (info) => (info.getValue() ? t(`kinds.${info.getValue() as ActivityKind}`) : dash),
          enableSorting: false,
          meta: { label: t("columns.kind") },
        }),
        helper.accessor("specimenCount", {
          header: t("columns.specimens"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.specimens") },
        }),
        helper.accessor("observationCount", {
          header: t("columns.observations"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.observations") },
        }),
        helper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => (
            <Badge variant={statusTone(info.getValue() === "active" ? "active" : "inactive")}>
              {t(`statuses.${info.getValue()}`)}
            </Badge>
          ),
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.status"),
            filter: {
              variant: "multiSelect",
              options: ACTIVITY_STATUSES.map((value) => ({ value, label: t(`statuses.${value}`) })),
            },
          },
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
                  <ActivityDefinitionRowActions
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
