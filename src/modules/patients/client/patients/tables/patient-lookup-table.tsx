"use client";

import { useCallback } from "react";
import { CalendarPlusIcon, ChevronRightIcon, UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DataTable, DataTableToolbar, useServerDataTable } from "@/modules/shared/client/table";
import { patientsQueryConfig, type PatientRow } from "../../../entities/patient";
import { usePatientColumns } from "./patient-columns";

const getRowId = (row: PatientRow) => row.id;

/** The page each list can jump straight to for a patient: `<basePath>/<patient id>/<segment>`. */
const ADD = {
  records: { segment: "upload", icon: UploadIcon },
  appointments: { segment: "book", icon: CalendarPlusIcon },
} as const;

/**
 * The patient list as the way into something about a patient (their medical records, their appointments): choosing
 * one opens `<basePath>/<patient id>`, and with `canAdd` each patient also has a shortcut to add one. Looking a patient up is not managing them, so there is no edit or delete
 * (that is the Patients page).
 */
export function PatientLookupTable({
  rows,
  rowCount,
  basePath,
  purpose,
  canAdd,
  choose = false,
}: {
  rows: PatientRow[];
  rowCount: number;
  basePath: string;
  purpose: keyof typeof ADD;
  canAdd: boolean;
  /** Choosing a patient to add something for: the name and the one action both open the add page. */
  choose?: boolean;
}) {
  const t = useTranslations("patients.patients");
  const nameHref = useCallback((id: string) => `${basePath}/${id}${choose ? `/${ADD[purpose].segment}` : ""}`, [basePath, choose, purpose]);
  const renderActions = useCallback(
    (row: PatientRow) => {
      const { segment, icon: AddIcon } = ADD[purpose];
      if (choose) {
        return (
          <Link
            href={nameHref(row.id)}
            aria-label={t(`lookup.${purpose}.addLabel`, { name: row.name })}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "ms-auto whitespace-nowrap")}
          >
            <AddIcon className="size-4" aria-hidden="true" />
            {t(`lookup.${purpose}.add`)}
          </Link>
        );
      }
      return (
        <div className="flex items-center justify-end gap-1">
          {canAdd ? (
            <Link
              href={`${basePath}/${row.id}/${segment}`}
              aria-label={t(`lookup.${purpose}.addLabel`, { name: row.name })}
              title={t(`lookup.${purpose}.add`)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "whitespace-nowrap")}
            >
              <AddIcon className="size-4" aria-hidden="true" />
              <span className="hidden @min-[72rem]/lookup:inline">{t(`lookup.${purpose}.add`)}</span>
            </Link>
          ) : null}
          <Link
            href={nameHref(row.id)}
            aria-label={t(`lookup.${purpose}.openLabel`, { name: row.name })}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "whitespace-nowrap")}
          >
            <span className="@min-[72rem]/lookup:hidden">{t("lookup.view")}</span>
            <span className="hidden @min-[72rem]/lookup:inline">{t(`lookup.${purpose}.open`)}</span>
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          </Link>
        </div>
      );
    },
    [t, nameHref, basePath, purpose, canAdd, choose],
  );
  const columns = usePatientColumns(nameHref, renderActions, "footer");
  const { table, isPending, reset } = useServerDataTable({ columns, data: rows, rowCount, config: patientsQueryConfig, getRowId });

  return (
    // The actions shorten by the room the list has (not the screen: the sidebar takes some of it), so they stay on one line.
    <div className="@container/lookup">
      <DataTable
        table={table}
        label={t("title")}
        isPending={isPending}
        grid
        pageSizes={patientsQueryConfig.pageSizes}
        toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
      />
    </div>
  );
}
