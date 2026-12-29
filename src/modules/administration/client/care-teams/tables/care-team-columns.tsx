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
import { CARE_TEAM_STATUSES, isCareTeamStatus, type CareTeamRow } from "../../../entities/care-team";
import type { deleteCareTeamAction } from "../../../server/actions/care-teams";
import { CareTeamRowActions, type CareTeamRowPermissions } from "./care-team-row-actions";

const helper = createDataTableColumnHelper<CareTeamRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function useCareTeamColumns(
  deleteAction: typeof deleteCareTeamAction,
  permissions: CareTeamRowPermissions,
) {
  const t = useTranslations("administration.careTeams");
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
        helper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => {
            const status = info.getValue();
            if (!status) return dash;
            return (
              <Badge variant={statusTone(status === "active" ? "active" : "inactive")}>
                {isCareTeamStatus(status) ? t(`statuses.${status}`) : status}
              </Badge>
            );
          },
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.status"),
            card: "badge",
            filter: {
              variant: "multiSelect",
              options: CARE_TEAM_STATUSES.map((value) => ({ value, label: t(`statuses.${value}`) })),
            },
          },
        }),
        helper.accessor("category", {
          header: t("columns.category"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.category") },
        }),
        helper.accessor("subject", {
          header: t("columns.subject"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.subject") },
        }),
        helper.accessor("participantCount", {
          header: t("columns.participants"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.participants") },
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
            <CareTeamRowActions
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
