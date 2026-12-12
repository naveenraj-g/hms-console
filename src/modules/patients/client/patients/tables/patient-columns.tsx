"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Link } from "@/i18n/navigation";
import { DataTableColumnHeader, createDataTableColumnHelper, multiSelectFilterFn } from "@/modules/shared/client/table";
import { ACTIVE_FILTER_VALUES, GENDERS, type PatientRow } from "../../../entities/patient";

const helper = createDataTableColumnHelper<PatientRow>();

function UpdatedAt({ iso }: { iso: string }) {
  const clock = useDateTime();
  if (!iso) return <span className="text-muted-foreground">-</span>;
  return <time dateTime={iso}>{clock.date(iso)}</time>;
}

const dash = <span className="text-muted-foreground">-</span>;

/**
 * The patient columns of every patient list; each list says where a name leads and what its last column holds. Both
 * functions must keep their identity between renders. Columns need translated labels, so they are built in a hook
 * and memoised (TanStack Table needs a stable array). `actionsInCard` is where the actions sit in the grid layout.
 */
export function usePatientColumns(nameHref: (id: string) => string, renderActions: (row: PatientRow) => ReactNode, actionsInCard?: "footer") {
  const t = useTranslations("patients.patients");

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.name")} />,
          cell: (info) => (
            <Link href={nameHref(info.row.original.id)} className="font-medium underline-offset-4 hover:underline">
              {info.getValue()}
            </Link>
          ),
          meta: { label: t("columns.name") },
        }),
        helper.accessor("identifier", { header: t("columns.identifier"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.identifier") } }),
        helper.accessor("gender", {
          header: t("columns.gender"),
          cell: (info) => ((GENDERS as readonly string[]).includes(info.getValue()) ? t(`gender.${info.getValue() as (typeof GENDERS)[number]}`) : dash),
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: { label: t("columns.gender"), card: "field", filter: { variant: "multiSelect", options: GENDERS.map((value) => ({ value, label: t(`gender.${value}`) })) } },
        }),
        helper.accessor("age", { header: t("columns.age"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.age") } }),
        helper.accessor("phone", { header: t("columns.phone"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.phone") } }),
        helper.accessor("active", {
          header: t("columns.status"),
          cell: (info) => (
            <span className="flex flex-wrap gap-1">
              <Badge variant={statusTone(info.getValue() ? "active" : "inactive")}>{info.getValue() ? t("status.active") : t("status.inactive")}</Badge>
              {info.row.original.deceased ? <Badge variant="danger">{t("status.deceased")}</Badge> : null}
            </span>
          ),
          enableSorting: false,
          // The URL holds "true" / "false"; the filter compares the boolean as text.
          filterFn: multiSelectFilterFn,
          meta: {
            label: t("columns.status"),
            filter: { variant: "multiSelect", options: ACTIVE_FILTER_VALUES.map((value) => ({ value, label: t(value === "true" ? "status.active" : "status.inactive") })) },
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
          cell: (info) => renderActions(info.row.original),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: actionsInCard },
        }),
      ]),
    [t, nameHref, renderActions, actionsInCard],
  );
}
