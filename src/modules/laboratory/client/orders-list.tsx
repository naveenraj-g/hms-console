"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, DataTableUrlFilters, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import type { ActionError } from "@/modules/shared/entities/errors";
import { statusTone } from "@/modules/shared/entities/status-tone";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { laboratoryPaths } from "../entities/paths";
import { ReportQuickViewMenu, ViewReportButton } from "./report-view";
import { PAYMENT_STATES, type LabOrder, type RespondToOrderInput } from "../entities/lab-order";

type ActionResult = { serverError?: ActionError; validationErrors?: unknown } | undefined;
const helper = createDataTableColumnHelper<LabOrder>();
const getRowId = (order: LabOrder) => order.id;

export type RespondAction = (input: RespondToOrderInput) => Promise<ActionResult>;

/** The sentence to show for a failed action: the reason the server gave, else the translated error code. */
function useFailureText() {
  const errors = useTranslations("errors");
  const t = useTranslations("laboratory.orders");
  return (result: ActionResult): string => {
    const error = result?.serverError;
    if (!error) return t("failed");
    const base = error.detail ?? errors(`codes.${error.code}`);
    return error.reference ? `${base} (${errors("form.reference", { reference: error.reference })})` : base;
  };
}

function DeclineDialog({ order, respond, onClose }: { order: LabOrder | null; respond: RespondAction; onClose: () => void }) {
  const t = useTranslations("laboratory.orders");
  const failure = useFailureText();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const submit = () => {
    if (!order) return;
    if (!reason.trim()) return setProblem(t("decline.reasonRequired"));
    startTransition(async () => {
      const result = await respond({ requestId: order.id, decision: "rejected", reason: reason.trim() });
      if (result?.serverError || result?.validationErrors) return setProblem(failure(result));
      setReason("");
      setProblem(null);
      onClose();
      router.refresh();
    });
  };

  return (
    <Dialog open={order !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("decline.title", { test: order?.test ?? "" })}</DialogTitle>
          <DialogDescription>{t("decline.description", { patient: order?.patient.name ?? "" })}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="decline-reason" className="text-sm font-medium">
            {t("decline.reason")}
          </label>
          <Textarea id="decline-reason" rows={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} aria-invalid={problem ? true : undefined} />
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            {t("decline.cancel")}
          </Button>
          <Button type="button" variant="destructive" disabled={busy} onClick={submit}>
            {t("decline.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Rows({ orders, mode, respond, onDecline, hidePatient, discipline, dateFilter }: { orders: LabOrder[]; mode: "new" | "accepted" | "completed" | "rejected"; respond: RespondAction; onDecline: (order: LabOrder) => void; hidePatient: boolean; discipline: Discipline; dateFilter: boolean }) {
  const t = useTranslations("laboratory.orders");
  const failure = useFailureText();
  const clock = useDateTime();
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const accept = (order: LabOrder) => {
    setBusyId(order.id);
    startTransition(async () => {
      const result = await respond({ requestId: order.id, decision: "accepted", reason: "" });
      setProblem(result?.serverError || result?.validationErrors ? failure(result) : null);
      setBusyId(null);
      router.refresh();
    });
  };

  const columns = useMemo(() => {
    const patient = helper.accessor((order) => order.patient.name, {
      id: "patient",
      header: t("columns.patient"),
      cell: (info) => (
        <span className="flex flex-col">
          <span className="font-medium">{info.getValue()}</span>
          <span className="text-xs text-muted-foreground">{info.row.original.patient.identifier}</span>
        </span>
      ),
      enableSorting: false,
      meta: { label: t("columns.patient"), card: "title" },
    });
    const test = helper.accessor("test", {
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.test")} />,
      cell: (info) => (
        <span className="flex flex-col">
          <span>{info.getValue()}</span>
          {info.row.original.reason ? <span className="text-xs text-muted-foreground">{info.row.original.reason}</span> : null}
        </span>
      ),
      meta: { label: t("columns.test"), card: hidePatient ? "title" : "field" },
    });
    return helper.columns([
      ...(hidePatient ? [] : [patient]),
      test,
      helper.accessor((order) => (order.priority ? humanizeCode(order.priority) : ""), { id: "priority", header: t("columns.priority"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.priority") } }),
      helper.accessor((order) => order.doctor, { id: "doctor", header: t("columns.doctor"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.doctor") } }),
      helper.accessor("orderedAt", {
        header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.ordered")} />,
        cell: (info) => <span className="whitespace-nowrap">{clock.shortDateTime(info.getValue())}</span>,
        sortFn: "basic",
        meta: { label: t("columns.ordered") },
      }),
      helper.accessor("payment", {
        header: t("columns.payment"),
        cell: (info) => <Badge variant={info.getValue() === "paid" ? "success" : info.getValue() === "awaiting" ? "warning" : "outline"}>{t(`payment.${info.getValue()}`)}</Badge>,
        enableSorting: false,
        meta: { label: t("columns.payment"), card: "field" },
      }),
      helper.display({
        id: "status",
        header: t("columns.status"),
        cell: (info) => {
          const order = info.row.original;
          return order.response ? (
            <span className="flex flex-col gap-0.5">
              {/* A finished order shows "Completed"; the lab's answer (Accepted) is what it was before. */}
              <Badge variant={statusTone(order.completed ? "completed" : order.response.status)} className="w-fit">
                {humanizeCode(order.completed ? "completed" : order.response.status)}
              </Badge>
              {order.response.reason ? <span className="text-xs text-muted-foreground">{order.response.reason}</span> : null}
              {order.response.by ? <span className="text-xs text-muted-foreground">{t("by", { name: order.response.by })}</span> : null}
            </span>
          ) : (
            <Badge variant="outline">{t("waiting")}</Badge>
          );
        },
        enableSorting: false,
        meta: { label: t("columns.status"), card: "field" },
      }),
      helper.display({
        id: "actions",
        header: () => <span className="sr-only">{t("columns.actions")}</span>,
        cell: (info) => {
          const order = info.row.original;
          if (mode === "new")
            return (
              <span className="flex gap-2">
                {/* Strict prepay: accepted only when paid (the server checks again). */}
                <Button type="button" size="sm" disabled={busyId === order.id || order.payment !== "paid"} title={order.payment !== "paid" ? t("acceptAfterPayment") : undefined} onClick={() => accept(order)}>
                  {t("accept")}
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busyId === order.id} onClick={() => onDecline(order)}>
                  {t("decline.open")}
                </Button>
              </span>
            );
          if (mode === "rejected") return null;
          return (
            <span className="flex gap-2">
              {mode === "completed" ? <ViewReportButton orderId={order.id} test={order.test} /> : null}
              <Link href={laboratoryPaths.order(discipline, order.id)} className={buttonVariants({ size: "sm", variant: "outline" })}>
                {t("open")}
              </Link>
              {mode === "completed" ? <ReportQuickViewMenu orderId={order.id} test={order.test} /> : null}
            </span>
          );
        },
        enableSorting: false,
        meta: { label: t("columns.actions"), card: "footer" },
      }),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, clock, hidePatient, mode, busyId, discipline]);

  const table = useDataTable({ columns, data: orders, getRowId });

  return (
    <div className="flex flex-col gap-3">
      {problem ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
      <DataTable
        table={table}
        label={t(`tabs.${mode}`, { count: orders.length })}
        grid
        layoutKey={`layout-${mode}`}
        emptyState={orders.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t(`empty.${mode}`)}</p> : undefined}
        toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
            {/* The filters are in the address: the server reads and sends only the matching orders. */}
            {dateFilter ? (
              <DataTableUrlFilters
                filters={[
                  { kind: "range", param: "ordered", title: t("columns.ordered") },
                  { kind: "list", param: "payment", title: t("columns.payment"), options: PAYMENT_STATES.map((state) => ({ value: state, label: t(`payment.${state}`) })) },
                ]}
              />
            ) : null}
          </DataTableToolbar>
        }
      />
    </div>
  );
}

/** One patient's orders at a desk, sorted into To accept, Accepted, Completed and Declined. `hidePatient` leaves the patient column out when the page already names the patient. */
export function OrdersList({ orders, respond, hidePatient = false, discipline = "pathology", dateFilter = false }: { orders: LabOrder[]; respond: RespondAction; hidePatient?: boolean; discipline?: Discipline; dateFilter?: boolean }) {
  const t = useTranslations("laboratory.orders");
  const [declining, setDeclining] = useState<LabOrder | null>(null);
  const fresh = orders.filter((order) => !order.response);
  const accepted = orders.filter((order) => order.response?.status === "accepted" && !order.completed);
  const completed = orders.filter((order) => order.response?.status === "accepted" && order.completed);
  const declined = orders.filter((order) => order.response?.status === "rejected");

  return (
    <>
      <Tabs defaultValue="new">
        <TabsList>
          <TabsTrigger value="new">{t("tabs.new", { count: fresh.length })}</TabsTrigger>
          <TabsTrigger value="accepted">{t("tabs.accepted", { count: accepted.length })}</TabsTrigger>
          <TabsTrigger value="completed">{t("tabs.completed", { count: completed.length })}</TabsTrigger>
          <TabsTrigger value="rejected">{t("tabs.rejected", { count: declined.length })}</TabsTrigger>
        </TabsList>
        <TabsContent value="new">
          <Rows orders={fresh} mode="new" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} dateFilter={dateFilter} />
        </TabsContent>
        <TabsContent value="accepted">
          <Rows orders={accepted} mode="accepted" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} dateFilter={dateFilter} />
        </TabsContent>
        <TabsContent value="completed">
          <Rows orders={completed} mode="completed" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} dateFilter={dateFilter} />
        </TabsContent>
        <TabsContent value="rejected">
          <Rows orders={declined} mode="rejected" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} dateFilter={dateFilter} />
        </TabsContent>
      </Tabs>
      <DeclineDialog order={declining} respond={respond} onClose={() => setDeclining(null)} />
    </>
  );
}
