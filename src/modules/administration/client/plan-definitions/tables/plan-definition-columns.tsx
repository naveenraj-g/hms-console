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
import { PLAN_STATUSES, PLAN_TYPES, type PlanDefinitionRow, type PlanDefinitionType } from "../../../entities/plan-definition";
import type { deletePlanDefinitionAction } from "../../../server/actions/plan-definitions";
import { PlanDefinitionRowActions, type PlanDefinitionRowPermissions } from "./plan-definition-row-actions";

const helper = createDataTableColumnHelper<PlanDefinitionRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function usePlanDefinitionColumns(
  deleteAction: typeof deletePlanDefinitionAction,
  permissions: PlanDefinitionRowPermissions,
) {
  const t = useTranslations("administration.planDefinitions");
  const { canUpdate, canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("title", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.title")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.title"), card: "title" },
        }),
        helper.accessor("type", {
          header: t("columns.type"),
          cell: (info) => {
            const val = info.getValue();
            if (!val) return dash;
            return (PLAN_TYPES as readonly string[]).includes(val) ? t(`types.${val as PlanDefinitionType}`) : val;
          },
          enableSorting: false,
          meta: { label: t("columns.type") },
        }),
        helper.accessor("actionCount", {
          header: t("columns.actionsCount"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.actionsCount") },
        }),
        helper.accessor("goalCount", {
          header: t("columns.goals"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.goals") },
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
              options: PLAN_STATUSES.map((value) => ({ value, label: t(`statuses.${value}`) })),
            },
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
          cell: (info) => (
            <PlanDefinitionRowActions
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
