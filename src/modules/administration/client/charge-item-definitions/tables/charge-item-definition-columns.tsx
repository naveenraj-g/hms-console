"use client";

import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import {
  DataTableColumnHeader,
  createDataTableColumnHelper,
  multiSelectFilterFn,
} from "@/modules/shared/client/table";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  CHARGE_ITEM_DEFINITION_STATUSES,
  type ChargeItemDefinitionRow,
} from "../../../entities/charge-item-definition";
import type { deleteChargeItemDefinitionAction } from "../../../server/actions/charge-item-definitions";
import {
  ChargeItemDefinitionRowActions,
  type ChargeItemDefinitionRowPermissions,
} from "./charge-item-definition-row-actions";

const helper = createDataTableColumnHelper<ChargeItemDefinitionRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function useChargeItemDefinitionColumns(
  deleteAction: typeof deleteChargeItemDefinitionAction,
  permissions: ChargeItemDefinitionRowPermissions,
) {
  const t = useTranslations("administration.chargeItemDefinitions");
  const format = useFormatter();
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
        helper.accessor("basePrice", {
          header: t("columns.price"),
          cell: (info) =>
            info.getValue() ? format.number(Number(info.getValue()), { style: "currency", currency: info.row.original.currency }) : dash,
          enableSorting: false,
          meta: { label: t("columns.price") },
        }),
        helper.accessor("instanceCount", {
          header: t("columns.instances"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.instances") },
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
              options: CHARGE_ITEM_DEFINITION_STATUSES.map((value) => ({
                value,
                label: t(`statuses.${value}`),
              })),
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
                  <ChargeItemDefinitionRowActions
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
    [t, format, deleteAction, canUpdate, canDelete],
  );
}
