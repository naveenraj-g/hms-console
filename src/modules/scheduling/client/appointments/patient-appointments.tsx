"use client";
// The table object is stable while its rows and filters change: opt out of the React Compiler's caching.
"use no memo";

import { useCallback, useMemo, useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, multiSelectFilterFn, useDataTable } from "@/modules/shared/client/table";
import { toAppointmentView, VISIT_TYPES } from "../../entities/booking/directory";
import type { Appointment } from "../../entities/booking/fhir";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import type { changeAppointmentAction } from "../../server/actions/appointments";
import { CancelAppointmentDialog, EditDetailsDialog } from "./appointment-dialogs";
import {
  AppointmentActions,
  AppointmentCard,
  AppointmentPatient,
  AppointmentStatus,
  AppointmentWhen,
  type AppointmentItem,
  type AppointmentState,
  type Change,
} from "./appointment-parts";

const helper = createDataTableColumnHelper<AppointmentItem>();
const getRowId = (item: AppointmentItem) => item.id;
const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b)).map((value) => ({ value, label: value }));

/**
 * Appointments, as a table (the default) or cards, with search and filters. What is still to come is
 * listed first, soonest at the top, and can be rescheduled, edited or cancelled. With a `patientId` they are that
 * patient's; without, everyone's, and each row names its patient.
 */
export function PatientAppointments({ patientId, appointments, now, action }: { patientId?: string; appointments: Appointment[]; now: string; action: typeof changeAppointmentAction }) {
  const t = useTranslations("scheduling.appointments.list");
  const tb = useTranslations("scheduling.appointments.book");
  const router = useRouter();
  const [change, setChange] = useState<Change | null>(null);
  // Arrived and completed need no form: one click, then the list is read again.
  const { execute } = useAction(action, {
    onSuccess: ({ input }) => {
      toast.add({ type: "success", title: t(input.change === "complete" ? "completed" : "arrived") });
      router.refresh();
    },
    onError: () => toast.add({ type: "error", title: t("failed") }),
  });
  const onChange = useCallback(
    (next: Change) => {
      if (next.kind === "arrive" || next.kind === "complete") execute({ change: next.kind, id: next.id });
      else setChange(next);
    },
    [execute],
  );

  const items = useMemo(() => {
    const at = (value: string) => Date.parse(value);
    const all = appointments
      .map(toAppointmentView)
      .filter((item) => !patientId || item.patientId === patientId)
      .map((item): AppointmentItem => ({ ...item, state: item.status === "booked" && at(item.start) >= at(now) ? "upcoming" : item.status }));
    const upcoming = all.filter((item) => item.state === "upcoming").sort((a, b) => at(a.start) - at(b.start));
    const rest = all.filter((item) => item.state !== "upcoming").sort((a, b) => at(b.start) - at(a.start));
    return [...upcoming, ...rest];
  }, [appointments, patientId, now]);

  const columns = useMemo(() => {
    const filter = (options: { value: string; label: string }[]) => ({ variant: "multiSelect" as const, options });
    return helper.columns([
      ...(patientId
        ? []
        : [
            helper.accessor("patient", {
              header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
              cell: (info) => <AppointmentPatient item={info.row.original} />,
              sortFn: "alphanumeric",
              meta: { label: t("columns.patient") },
            }),
          ]),
      helper.accessor("start", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.when")} />,
        cell: (info) => <AppointmentWhen item={info.row.original} />,
        sortFn: "basic",
        meta: { label: t("columns.when") },
      }),
      helper.accessor("doctor", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.doctor")} />,
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
        filterFn: multiSelectFilterFn,
        meta: { label: t("columns.doctor"), filter: filter(unique(items.map((item) => item.doctor))) },
      }),
      helper.accessor("specialty", {
        header: t("columns.specialty"),
        enableSorting: false,
        filterFn: multiSelectFilterFn,
        meta: { label: t("columns.specialty"), filter: filter(unique(items.map((item) => item.specialty))) },
      }),
      helper.accessor("visitType", {
        header: t("columns.visitType"),
        cell: (info) => tb(`visit.${info.getValue()}`),
        enableSorting: false,
        filterFn: multiSelectFilterFn,
        meta: { label: t("columns.visitType"), filter: filter((VISIT_TYPES).map((value) => ({ value, label: tb(`visit.${value}`) }))) },
      }),
      helper.accessor("location", { header: t("columns.place"), enableSorting: false, meta: { label: t("columns.place") } }),
      helper.accessor("reason", { header: t("columns.reason"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.reason") } }),
      helper.accessor("state", {
        header: t("columns.status"),
        cell: (info) => <AppointmentStatus item={info.row.original} />,
        enableSorting: false,
        filterFn: multiSelectFilterFn,
        meta: {
          label: t("columns.status"),
          filter: filter((["upcoming", "arrived", "fulfilled", "cancelled"] satisfies AppointmentState[]).map((value) => ({ value, label: t(`status.${value}`) }))),
        },
      }),
      helper.display({
        id: "actions",
        header: () => <span className="sr-only">{t("columns.actions")}</span>,
        cell: (info) => <AppointmentActions item={info.row.original} onChange={onChange} />,
        enableSorting: false,
        meta: { label: t("columns.actions") },
      }),
    ]);
  }, [t, tb, items, patientId, onChange]);

  const table = useDataTable({ columns, data: items, getRowId });

  const target = change ? items.find((item) => item.id === change.id) : undefined;
  const close = () => setChange(null);

  return (
    <>
      <DataTable
        table={table}
        label={t("title")}
        grid={{ renderCard: (item) => <AppointmentCard item={item} onChange={onChange} withPatient={!patientId} />, className: "grid-cols-1 xl:grid-cols-2" }}
        emptyState={items.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t("none")}</p> : undefined}
        toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />}
      />

      {change && target ? (
        change.kind === "edit" ? <EditDetailsDialog item={target} action={action} onClose={close} /> : <CancelAppointmentDialog item={target} action={action} onClose={close} />
      ) : null}
    </>
  );
}
