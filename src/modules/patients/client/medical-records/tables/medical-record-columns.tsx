"use client";

import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { FileTextIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { useMounted } from "@/modules/shared/client/use-mounted";
import { DataTableColumnHeader, createDataTableColumnHelper, multiSelectFilterFn } from "@/modules/shared/client/table";
import { DOCUMENT_STATUSES, type DocumentReferenceRow } from "../../../entities/document-reference";
import { patientPaths } from "../../../entities/paths";
import type { deleteDocumentReferenceAction } from "../../../server/actions/document-references";
import { MedicalRecordRowActions, type MedicalRecordRowPermissions } from "./medical-record-row-actions";

const helper = createDataTableColumnHelper<DocumentReferenceRow>();
const dash = <span className="text-muted-foreground">-</span>;

/**
 * A date (or date and time) in the reader's language; partial dates are shown as stored. A time is shown in the
 * reader's own time zone, which the server does not know: the server's HTML (and the first browser render) use UTC,
 * and it switches to local time once the page has loaded.
 */
function When({ value, withTime }: { value: string; withTime?: boolean }) {
  const format = useFormatter();
  const mounted = useMounted();
  if (!value) return dash;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return <>{format.dateTime(new Date(year, month - 1, day), { dateStyle: "medium" })}</>;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <>{value}</>;
  const timeZone = mounted ? undefined : "UTC";
  return <time dateTime={value}>{format.dateTime(date, withTime ? { dateStyle: "medium", timeStyle: "short", timeZone } : { dateStyle: "medium", timeZone })}</time>;
}

/** Columns need translated labels, so they are built in a hook and memoised. `showPatient` is off on a patient's own page. */
export function useMedicalRecordColumns(deleteAction: typeof deleteDocumentReferenceAction, permissions: MedicalRecordRowPermissions, showPatient: boolean) {
  const t = useTranslations("patients.medicalRecords");
  const { canDelete } = permissions;

  return useMemo(
    () =>
      helper.columns([
        helper.accessor("title", {
          header: t("columns.title"),
          cell: (info) => {
            const row = info.row.original;
            return (
              <span className="flex items-center gap-2">
                <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                {/* Opens the first file in a new tab, through the server: it checks the record and sends a short-lived link. */}
                {row.fileCount > 0 ? (
                  <a href={`/api/patients/document-references/${row.id}/file?index=0&disposition=inline`} target="_blank" rel="noopener noreferrer" className="font-medium underline-offset-4 hover:underline">
                    {info.getValue()}
                  </a>
                ) : (
                  <span className="font-medium">{info.getValue()}</span>
                )}
                {row.fileCount > 1 ? <Badge variant="secondary">{t("fileCount", { count: row.fileCount })}</Badge> : null}
              </span>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.title") },
        }),
        helper.accessor("type", { header: t("columns.type"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.type") } }),
        ...(showPatient
          ? [
              helper.accessor("subject", {
                header: t("columns.patient"),
                cell: (info) =>
                  info.row.original.patientId ? (
                    <Link href={patientPaths.records(info.row.original.patientId)} className="underline-offset-4 hover:underline">
                      {info.getValue()}
                    </Link>
                  ) : (
                    info.getValue() || dash
                  ),
                enableSorting: false,
                meta: { label: t("columns.patient") },
              }),
            ]
          : []),
        helper.accessor("recordDate", { header: t("columns.recordDate"), cell: (info) => <When value={info.getValue()} />, enableSorting: false, meta: { label: t("columns.recordDate") } }),
        helper.accessor("date", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.added")} />,
          cell: (info) => <When value={info.getValue()} withTime />,
          meta: { label: t("columns.added") },
        }),
        helper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => {
            const status = info.getValue();
            return <Badge variant={status === "current" ? "default" : "secondary"}>{(DOCUMENT_STATUSES as readonly string[]).includes(status) ? t(`status.${status as (typeof DOCUMENT_STATUSES)[number]}`) : status}</Badge>;
          },
          enableSorting: false,
          filterFn: multiSelectFilterFn,
          meta: { label: t("columns.status"), filter: { variant: "multiSelect", options: DOCUMENT_STATUSES.map((value) => ({ value, label: t(`status.${value}`) })) } },
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => <MedicalRecordRowActions row={info.row.original} canDelete={canDelete} deleteAction={deleteAction} />,
          enableSorting: false,
          meta: { label: t("columns.actions") },
        }),
      ]),
    [t, deleteAction, canDelete, showPatient],
  );
}
