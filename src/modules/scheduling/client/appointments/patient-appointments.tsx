"use client";
// The table object is stable while its rows and filters change: opt out of the React Compiler's caching.
"use no memo";

import { useCallback, useMemo, useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, useServerDataTable } from "@/modules/shared/client/table";
import { APPOINTMENT_STATUSES, APPOINTMENT_TABS, TAB_STATUSES, appointmentsQueryConfig, type AppointmentCounts, type AppointmentScope, type AppointmentTab } from "../../entities/appointment";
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
  type Change,
} from "./appointment-parts";

type AppointmentStatusKey = (typeof APPOINTMENT_STATUSES)[number];
const helper = createDataTableColumnHelper<AppointmentItem>();
const getRowId = (item: AppointmentItem) => item.id;

/**
 * Appointments, as a table (the default) or cards, with search and filters. What is still to come is
 * listed first, soonest at the top, and can be rescheduled, edited or cancelled. With a `patientId` they are that
 * patient's; without, everyone's, and each row names its patient.
 */
export function PatientAppointments({ patientId, scope, counts, appointments, rowCount, now, action }: { patientId?: string; scope: AppointmentScope; counts: AppointmentCounts; appointments: Appointment[]; rowCount: number; now: string; action: typeof changeAppointmentAction }) {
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

  // The server already filtered, sorted and paged: here each row only gets its display state.
  const items = useMemo(() => {
    const at = (value: string) => Date.parse(value);
    return appointments.map(toAppointmentView).map((item): AppointmentItem => ({ ...item, state: item.status === "booked" && at(item.start) >= at(now) ? "upcoming" : item.status }));
  }, [appointments, now]);

  const columns = useMemo(() => {
    const filter = (options: { value: string; label: string }[]) => ({ variant: "multiSelect" as const, options });
    return helper.columns([
      ...(patientId
        ? []
        : [
            helper.accessor("patient", {
              header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
              cell: (info) => <AppointmentPatient item={info.row.original} showMr={false} />,
              enableSorting: false,
              meta: { label: t("columns.patient") },
            }),
            helper.accessor("patientMr", {
              header: t("columns.mr"),
              cell: (info) => info.getValue() || <span className="text-muted-foreground">-</span>,
              enableSorting: false,
              meta: { label: t("columns.mr") },
            }),
          ]),
      helper.accessor("start", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.when")} />,
        cell: (info) => <AppointmentWhen item={info.row.original} />,
        // Sorted on the FHIR server (`_sort=date`).
        meta: { label: t("columns.when") },
      }),
      helper.accessor("doctor", {
        header: t("columns.doctor"),
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
        enableSorting: false,
        meta: { label: t("columns.doctor") },
      }),
      helper.accessor("referredBy", {
        header: t("columns.referredBy"),
        cell: (info) => info.getValue() || <span className="text-muted-foreground">-</span>,
        enableSorting: false,
        meta: { label: t("columns.referredBy"), card: "hidden" },
      }),
      helper.accessor("visitType", {
        header: t("columns.visitType"),
        cell: (info) => tb(`visit.${info.getValue()}`),
        enableSorting: false,
        meta: { label: t("columns.visitType"), filter: filter((VISIT_TYPES).map((value) => ({ value, label: tb(`visit.${value}`) }))) },
      }),
      helper.accessor("reason", { header: t("columns.reason"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.reason") } }),
      // Filtered on the FHIR server by the real status; the badge shows the display state ("upcoming").
      helper.accessor("status", {
        header: t("columns.status"),
        cell: (info) => <AppointmentStatus item={info.row.original} />,
        enableSorting: false,
        meta: {
          label: t("columns.status"),
          filter: filter(TAB_STATUSES[scope.tab].map((value) => ({ value, label: t(`status.${value as AppointmentStatusKey}`) }))),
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
  }, [t, tb, patientId, onChange, scope.tab]);

  const { table, isPending, reset } = useServerDataTable({ columns, data: items, rowCount, config: appointmentsQueryConfig, getRowId });

  const target = change ? items.find((item) => item.id === change.id) : undefined;
  const close = () => setChange(null);

  return (
    <>
      <AppointmentTabs scope={scope} counts={counts} />
      <DataTable
        table={table}
        label={t("title")}
        isPending={isPending}
        pageSizes={appointmentsQueryConfig.pageSizes}
        grid={{ renderCard: (item) => <AppointmentCard item={item} onChange={onChange} withPatient={!patientId} />, className: "grid-cols-1 xl:grid-cols-2" }}
        emptyState={rowCount === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t("none")}</p> : undefined}
        toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} isPending={isPending} onReset={reset} />}
      />

      {change && target ? (
        change.kind === "edit" ? <EditDetailsDialog item={target} action={action} onClose={close} /> : <CancelAppointmentDialog item={target} action={action} onClose={close} />
      ) : null}
    </>
  );
}

const scopeParsers = { tab: parseAsString, from: parseAsString, to: parseAsString, page: parseAsInteger };

/**
 * Today, completed and cancelled, and past (with a range of days). The choice and the days are in the address and the
 * FHIR server does the filtering, so a tab is a link you can share; changing one goes back to page 1.
 */
function AppointmentTabs({ scope, counts }: { scope: AppointmentScope; counts: AppointmentCounts }) {
  const t = useTranslations("scheduling.appointments.list");
  const [, setScope] = useQueryStates(scopeParsers, { shallow: false, history: "push" });
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tabs value={scope.tab} onValueChange={(value) => setScope({ tab: value === "today" ? null : (value as AppointmentTab), from: null, to: null, page: null })}>
        <TabsList aria-label={t("tabs.label")}>
          {APPOINTMENT_TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="px-3">
              {t(`tabs.${tab}`)} ({counts[tab]})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {scope.tab === "past" ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            {t("range.from")}
            <Input type="date" className="w-40" value={scope.from ?? ""} max={scope.to} onChange={(event) => setScope({ from: event.target.value || null, page: null })} />
          </label>
          <label className="flex items-center gap-2">
            {t("range.to")}
            <Input type="date" className="w-40" value={scope.to ?? ""} min={scope.from} onChange={(event) => setScope({ to: event.target.value || null, page: null })} />
          </label>
        </div>
      ) : null}
    </div>
  );
}
