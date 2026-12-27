"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTableColumnHeader, createDataTableColumnHelper } from "@/modules/shared/client/table";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { isMedicationStatus, type MedicationRow } from "../../../entities/medication";
import { MedicationRowActions } from "./medication-row-actions";

const helper = createDataTableColumnHelper<MedicationRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const dateTime = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{dateTime.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/** Columns need translated labels, so they are built in a hook and memoised. */
export function useMedicationColumns() {
  const t = useTranslations("administration.medications");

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
                {isMedicationStatus(status) ? t(`statuses.${status}`) : status}
              </Badge>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.status"), card: "badge" },
        }),
        helper.accessor("form", {
          header: t("columns.form"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.form") },
        }),
        helper.accessor("manufacturer", {
          header: t("columns.manufacturer"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.manufacturer") },
        }),
        helper.accessor("ingredientCount", {
          header: t("columns.ingredients"),
          cell: (info) => info.getValue(),
          enableSorting: false,
          meta: { label: t("columns.ingredients") },
        }),
        helper.accessor("lastUpdated", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.updated")} />,
          cell: (info) => <UpdatedAt iso={info.getValue()} />,
          meta: { label: t("columns.updated") },
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => <MedicationRowActions row={info.row.original} />,
          enableSorting: false,
          meta: { label: t("columns.actions") },
        }),
      ]),
    [t],
  );
}
