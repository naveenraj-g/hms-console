"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTableColumnHeader, createDataTableColumnHelper } from "@/modules/shared/client/table";
import type { SpecimenDefinitionRow } from "../../../entities/specimen-definition";
import type { deleteSpecimenDefinitionAction } from "../../../server/actions/specimen-definitions";
import {
  SpecimenDefinitionRowActions,
  type SpecimenDefinitionRowPermissions,
} from "./specimen-definition-row-actions";

const helper = createDataTableColumnHelper<SpecimenDefinitionRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function useSpecimenDefinitionColumns(
  deleteAction: typeof deleteSpecimenDefinitionAction,
  permissions: SpecimenDefinitionRowPermissions,
) {
  const t = useTranslations("administration.specimenDefinitions");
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
        helper.accessor("collection", {
          header: t("columns.collection"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.collection") },
        }),
        helper.accessor("container", {
          header: t("columns.container"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.container") },
        }),
        helper.accessor("timeAspect", {
          header: t("columns.timeAspect"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.timeAspect") },
        }),
        helper.accessor("testedCount", {
          header: t("columns.tested"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.tested") },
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
                  <SpecimenDefinitionRowActions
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

