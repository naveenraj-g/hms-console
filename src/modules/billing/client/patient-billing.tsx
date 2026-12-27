"use client";
// The table objects are stable while their rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, DataTableUrlFilters, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import type { ActionError } from "@/modules/shared/entities/errors";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { InvoiceDialog } from "./invoice-dialog";
import type { InvoicePatient } from "../entities/invoice-document";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  BILL_STATES,
  CURRENCY,
  INVOICE_STATUSES,
  PAYMENT_METHODS,
  type AddMedicinesToBillInput,
  type AddToBillInput,
  type BillMedicine,
  type BillOrder,
  type BillState,
  type BillingKind,
  type Charge,
  type GenerateInvoiceInput,
  type Invoice,
  type MarkPaidInput,
  type PatientBilling as PatientBillingData,
  type RemoveChargeInput,
  type SetPriceInput,
} from "../entities/billing";

const orderHelper = createDataTableColumnHelper<BillOrder>();
const medicineHelper = createDataTableColumnHelper<BillMedicine>();
const chargeHelper = createDataTableColumnHelper<Charge>();
const invoiceHelper = createDataTableColumnHelper<Invoice>();

const orderId = (row: { id: string }) => row.id;
const right = "text-right whitespace-nowrap";

type Result = { serverError?: ActionError; validationErrors?: unknown } | undefined;
export interface BillingActions {
  addToBill: (input: AddToBillInput) => Promise<Result>;
  addMedicinesToBill: (input: AddMedicinesToBillInput) => Promise<Result>;
  setPrice: (input: SetPriceInput) => Promise<Result>;
  removeCharge: (input: RemoveChargeInput) => Promise<Result>;
  generateInvoice: (input: GenerateInvoiceInput) => Promise<Result>;
  markPaid: (input: MarkPaidInput) => Promise<Result>;
}

/** Runs an action, says when it worked (a message), shows why it failed, and reads the page again. */
function useRun() {
  const errors = useTranslations("errors");
  const t = useTranslations("billing.bill");
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const run = (call: () => Promise<Result>, saved: string, onDone?: () => void) =>
    start(async () => {
      const result = await call();
      const error = result?.serverError;
      if (error || result?.validationErrors) {
        const base = error ? (error.detail ?? errors(`codes.${error.code}`)) : t("failed");
        setProblem(error?.reference ? `${base} (${errors("form.reference", { reference: error.reference })})` : base);
        return;
      }
      setProblem(null);
      toast.add({ type: "success", title: saved });
      onDone?.();
      router.refresh();
    });
  return { run, busy, problem, saving: t("saving") };
}

const Problem = ({ text }: { text: string | null }) =>
  text ? (
    <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
      {text}
    </p>
  ) : null;

const Empty = ({ text }: { text: string }) => <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{text}</p>;

function useMoney() {
  const format = useFormatter();
  return (value: number) => format.number(value, { style: "currency", currency: CURRENCY });
}

// -- Orders --------------------------------------------------------------------------------------------------------

function OrdersTab({ patientId, orders, actions, onAdded }: { patientId: string; orders: BillOrder[]; actions: BillingActions; onAdded: () => void }) {
  const t = useTranslations("billing.bill.orders");
  const clock = useDateTime();
  const money = useMoney();
  const { run, busy, problem, saving } = useRun();
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const canCharge = (order: BillOrder) => order.state === "not-charged" && order.price !== null;

  const toggle = (id: string, on: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const columns = useMemo(
    () =>
      orderHelper.columns([
        orderHelper.display({
          id: "select",
          header: () => <span className="sr-only">{t("columns.select")}</span>,
          cell: (info) => <Checkbox aria-label={info.row.original.test} disabled={!canCharge(info.row.original) || busy} checked={chosen.has(info.row.original.id)} onCheckedChange={(on) => toggle(info.row.original.id, on === true)} />,
          enableSorting: false,
          meta: { label: t("columns.select"), card: "field" },
        }),
        orderHelper.accessor("test", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.test")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.test"), card: "title" },
        }),
        orderHelper.accessor((order) => t(`kind.${order.kind}`), { id: "kind", header: t("columns.kind"), enableSorting: false, meta: { label: t("columns.kind") } }),
        orderHelper.accessor((order) => order.doctor, { id: "doctor", header: t("columns.doctor"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.doctor") } }),
        orderHelper.accessor("orderedAt", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.ordered")} />,
          cell: (info) => <span className="whitespace-nowrap">{clock.shortDateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.ordered") },
        }),
        orderHelper.display({
          id: "price",
          header: () => <span className="block text-right">{t("columns.price")}</span>,
          cell: (info) => <span className={right}>{info.row.original.price ? money(info.row.original.price.amount) : <span className="text-muted-foreground">{t("noPrice")}</span>}</span>,
          enableSorting: false,
          meta: { label: t("columns.price") },
        }),
        orderHelper.accessor("state", {
          header: t("columns.state"),
          cell: (info) => <Badge variant={info.getValue() === "paid" ? "success" : info.getValue() === "not-charged" ? "outline" : "info"}>{t(`state.${info.getValue() satisfies BillState}`)}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.state"), card: "field" },
        }),
      ]),
    [t, clock, money, busy, chosen],
  );
  const table = useDataTable({ columns, data: orders, getRowId: orderId });

  if (orders.length === 0) return <Empty text={t("empty")} />;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      <Problem text={problem} />
      <DataTable table={table} label={t("title")} grid layoutKey="bill-orders-layout" toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
            {/* The filters are in the address: the server reads and sends only the matching rows. */}
            <DataTableUrlFilters
              filters={[
                { kind: "range", param: "orderDate", title: t("columns.ordered") },
                { kind: "list", param: "orderState", title: t("columns.state"), options: BILL_STATES.map((state) => ({ value: state, label: t(`state.${state}`) })) },
              ]}
            />
          </DataTableToolbar>
        } />
      <div>
        <Button type="button" disabled={busy || chosen.size === 0} onClick={() => run(() => actions.addToBill({ patientId, orderIds: [...chosen] }), t("added"), () => {
          setChosen(new Set());
          onAdded();
        })}>
          {busy ? saving : t("add", { count: chosen.size })}
        </Button>
      </div>
    </div>
  );
}

// -- Medicines -----------------------------------------------------------------------------------------------------

/**
 * The prescribed medicines: what the doctor asked for next to what the pharmacy will give. Only a medicine the pharmacy has
 * prepared (a quantity fixed) can be charged, for exactly that quantity; the price is per unit from the clinic's price file.
 */
function MedicinesTab({ patientId, medicines, actions, onAdded }: { patientId: string; medicines: BillMedicine[]; actions: BillingActions; onAdded: () => void }) {
  const t = useTranslations("billing.bill.medicines");
  const clock = useDateTime();
  const money = useMoney();
  const { run, busy, problem, saving } = useRun();
  // The medicines chosen to charge.
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const canCharge = (medicine: BillMedicine) => medicine.state === "not-charged" && medicine.price !== null && medicine.dispense?.status === "preparation" && medicine.dispense.quantity > 0;

  const toggle = (id: string, on: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const ids = [...chosen];

  const columns = useMemo(
    () =>
      medicineHelper.columns([
        medicineHelper.display({
          id: "select",
          header: () => <span className="sr-only">{t("columns.select")}</span>,
          cell: (info) => <Checkbox aria-label={info.row.original.name} disabled={!canCharge(info.row.original) || busy} checked={chosen.has(info.row.original.id)} onCheckedChange={(on) => toggle(info.row.original.id, on === true)} />,
          enableSorting: false,
          meta: { label: t("columns.select"), card: "field" },
        }),
        medicineHelper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.medicine")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.medicine"), card: "title" },
        }),
        medicineHelper.accessor((medicine) => medicine.dosage, { id: "dosage", header: t("columns.dosage"), cell: (info) => (
            <span className="block w-64 max-w-full whitespace-normal wrap-break-word text-sm text-muted-foreground">{info.getValue() || "-"}</span>
          ), enableSorting: false, meta: { label: t("columns.dosage") } }),
        medicineHelper.display({
          id: "asked",
          header: t("columns.asked"),
          cell: (info) => {
            const medicine = info.row.original;
            return medicine.requestedQuantity > 0 ? <span className="whitespace-nowrap">{t("units", { count: medicine.requestedQuantity, unit: medicine.requestedUnit || medicine.price?.unit || t("unit") })}</span> : <span className="text-muted-foreground">-</span>;
          },
          enableSorting: false,
          meta: { label: t("columns.asked"), card: "field" },
        }),
        medicineHelper.accessor((medicine) => medicine.doctor, { id: "doctor", header: t("columns.doctor"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.doctor") } }),
        medicineHelper.accessor("orderedAt", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.ordered")} />,
          cell: (info) => <span className="whitespace-nowrap">{clock.shortDateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.ordered") },
        }),
        medicineHelper.display({
          id: "price",
          header: () => <span className="block text-right">{t("columns.price")}</span>,
          cell: (info) => {
            const medicine = info.row.original;
            return <span className={right}>{medicine.price ? t("perUnit", { price: money(medicine.price.amount), unit: medicine.price.unit || t("unit") }) : <span className="text-muted-foreground">{t("noPrice")}</span>}</span>;
          },
          enableSorting: false,
          meta: { label: t("columns.price") },
        }),
        medicineHelper.display({
          id: "units",
          header: t("columns.units"),
          cell: (info) => {
            const medicine = info.row.original;
            const dispense = medicine.dispense;
            if (!dispense) return <span className="text-muted-foreground">{t("pharmacy.waiting")}</span>;
            return (
              <span className="flex flex-col gap-0.5">
                {dispense.quantity > 0 ? <span className="whitespace-nowrap font-medium">{t("units", { count: dispense.quantity, unit: medicine.price?.unit || t("unit") })}</span> : <Badge variant={dispense.status === "on-hold" ? "warning" : "outline"} className="w-fit">{t(`pharmacy.${dispense.status}`)}</Badge>}
                {dispense.reason ? <span className="block w-48 max-w-full whitespace-normal wrap-break-word text-xs text-muted-foreground">{dispense.reason}</span> : null}
              </span>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.units") },
        }),
        medicineHelper.accessor("state", {
          header: t("columns.state"),
          cell: (info) => <Badge variant={info.getValue() === "paid" ? "success" : info.getValue() === "not-charged" ? "outline" : "info"}>{t(`state.${info.getValue() satisfies BillState}`)}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.state"), card: "field" },
        }),
      ]),
    [t, clock, money, busy, chosen],
  );
  const table = useDataTable({ columns, data: medicines, getRowId: orderId, initialColumnVisibility: { dosage: false } });

  const add = () => {
    run(() => actions.addMedicinesToBill({ patientId, items: ids.map((requestId) => ({ requestId })) }), t("added"), () => {
      setChosen(new Set());
      onAdded();
    });
  };

  if (medicines.length === 0) return <Empty text={t("empty")} />;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      <Problem text={problem} />
      <DataTable table={table} label={t("title")} grid layoutKey="bill-medicines-layout" toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
            {/* The filters are in the address: the server reads and sends only the matching rows. */}
            <DataTableUrlFilters
              filters={[
                { kind: "range", param: "medDate", title: t("columns.ordered") },
                { kind: "list", param: "medState", title: t("columns.state"), options: BILL_STATES.map((state) => ({ value: state, label: t(`state.${state}`) })) },
              ]}
            />
          </DataTableToolbar>
        } />
      <div>
        <Button type="button" disabled={busy || ids.length === 0} onClick={add}>
          {busy ? saving : t("add", { count: ids.length })}
        </Button>
      </div>
    </div>
  );
}

// -- The bill being made -------------------------------------------------------------------------------------------

function PriceDialog({ patientId, charge, actions, onClose }: { patientId: string; charge: Charge | null; actions: BillingActions; onClose: () => void }) {
  const t = useTranslations("billing.bill.charges.dialog");
  const money = useMoney();
  const { run, busy, problem, saving } = useRun();
  const [amount, setAmount] = useState(String(charge?.amount ?? ""));
  const [reason, setReason] = useState(charge?.reason ?? "");
  const [missing, setMissing] = useState(false);
  /** A changed amount needs its reason: said here, in the user's language, before anything is sent. */
  const save = () => {
    if (!charge) return;
    if (Number(amount) !== charge.listAmount && reason.trim().length < 3) return setMissing(true);
    setMissing(false);
    run(() => actions.setPrice({ patientId, chargeId: charge.id, amount, reason }), t("saved"), onClose);
  };

  return (
    <Dialog open={charge !== null} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title", { test: charge?.test ?? "" })}</DialogTitle>
          <DialogDescription>{t("hint", { price: money(charge?.listAmount ?? 0) })}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="charge-amount" className="text-sm font-medium">{t("amount")}</label>
            <Input id="charge-amount" className="w-40" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="charge-reason" className="text-sm font-medium">{t("reason")}</label>
            <Input id="charge-reason" maxLength={200} value={reason} aria-invalid={missing || undefined} onChange={(event) => setReason(event.target.value)} />
          </div>
          <Problem text={missing ? t("reasonRequired") : problem} />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={busy || !amount.trim()} onClick={save}>
            {busy ? saving : t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChargesTab({ patientId, kind, charges, actions, onIssued }: { patientId: string; kind: BillingKind; charges: Charge[]; actions: BillingActions; onIssued: () => void }) {
  const t = useTranslations("billing.bill.charges");
  const money = useMoney();
  const { run, busy, problem, saving } = useRun();
  const [editing, setEditing] = useState<Charge | null>(null);
  const open = useMemo(() => charges.filter((charge) => charge.status === "planned"), [charges]);

  const columns = useMemo(
    () =>
      chargeHelper.columns([
        chargeHelper.accessor("test", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.test")} />,
          cell: (info) => (
            <span className="font-medium">
              {info.getValue()}
              {info.row.original.kind === "medicine" ? <span className="block text-xs font-normal text-muted-foreground">{t("quantity", { count: info.row.original.quantity, unit: info.row.original.unit })}</span> : null}
            </span>
          ),
          meta: { label: t("columns.test"), card: "title" },
        }),
        chargeHelper.accessor("listAmount", {
          header: () => <span className="block text-right">{t("columns.listPrice")}</span>,
          cell: (info) => <span className={`${right} text-muted-foreground`}>{money(info.getValue())}</span>,
          enableSorting: false,
          meta: { label: t("columns.listPrice") },
        }),
        chargeHelper.accessor("amount", {
          header: () => <span className="block text-right">{t("columns.amount")}</span>,
          cell: (info) => <span className={`${right} font-medium`}>{money(info.getValue())}</span>,
          enableSorting: false,
          meta: { label: t("columns.amount") },
        }),
        chargeHelper.accessor((charge) => charge.reason, { id: "reason", header: t("columns.reason"), cell: (info) => <span className="text-sm text-muted-foreground">{info.getValue() || "-"}</span>, enableSorting: false, meta: { label: t("columns.reason") } }),
        chargeHelper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <span className="flex gap-2">
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setEditing(info.row.original)}>
                {t("edit")}
              </Button>
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => run(() => actions.removeCharge({ patientId, chargeId: info.row.original.id }), t("removed"))}>
                {t("remove")}
              </Button>
            </span>
          ),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" },
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, money, busy, patientId, actions],
  );
  const table = useDataTable({ columns, data: open, getRowId: orderId });

  if (open.length === 0) return <Empty text={t("empty")} />;
  const total = open.reduce((sum, charge) => sum + charge.amount, 0);

  return (
    <div className="flex flex-col gap-3">
      <Problem text={problem} />
      <DataTable table={table} label={t("title")} grid layoutKey="bill-charges-layout" toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
            {/* The filters are in the address: the server reads and sends only the matching rows. */}
            <DataTableUrlFilters
              filters={[
                { kind: "range", param: "chargeDate", title: t("filters.added") },
              ]}
            />
          </DataTableToolbar>
        } />
      <p className="flex items-center justify-between rounded-xl border bg-card px-4 py-3">
        <span className="font-semibold">{t("total")}</span>
        <span className="text-base font-semibold whitespace-nowrap">{money(total)}</span>
      </p>
      <div>
        <Button type="button" disabled={busy} onClick={() => run(() => actions.generateInvoice({ patientId, kind }), t("generated"), onIssued)}>
          {busy ? saving : t("generate")}
        </Button>
      </div>
      {/* Keyed by the charge, so each opening starts from that charge's values. */}
      {editing ? <PriceDialog key={editing.id} patientId={patientId} charge={editing} actions={actions} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}

// -- Invoices ------------------------------------------------------------------------------------------------------

function PayDialog({ patientId, invoice, actions, onClose }: { patientId: string; invoice: Invoice; actions: BillingActions; onClose: () => void }) {
  const t = useTranslations("billing.bill.invoices.dialog");
  const money = useMoney();
  const { run, busy, problem, saving } = useRun();
  const [method, setMethod] = useState<MarkPaidInput["method"]>("cash");

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title", { number: invoice.number })}</DialogTitle>
          <DialogDescription>{t("description", { total: money(invoice.total) })}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pay-method" className="text-sm font-medium">{t("method")}</label>
          <NativeSelect id="pay-method" className="w-48" value={method} onChange={(event) => setMethod(event.target.value as MarkPaidInput["method"])}>
            {PAYMENT_METHODS.map((item) => (
              <NativeSelectOption key={item} value={item}>
                {t(`methods.${item}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Problem text={problem} />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={busy} onClick={() => run(() => actions.markPaid({ patientId, invoiceId: invoice.id, method }), t("saved"), onClose)}>
            {busy ? saving : t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const KNOWN_STATUSES = ["issued", "balanced", "cancelled", "draft"] as const;
const isKnownStatus = (status: string): status is (typeof KNOWN_STATUSES)[number] => (KNOWN_STATUSES as readonly string[]).includes(status);

function InvoicesTab({ patientId, patient, invoices, actions }: { patientId: string; patient: InvoicePatient; invoices: Invoice[]; actions: BillingActions }) {
  const t = useTranslations("billing.bill.invoices");
  const clock = useDateTime();
  const money = useMoney();
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [viewing, setViewing] = useState<Invoice | null>(null);

  const columns = useMemo(
    () =>
      invoiceHelper.columns([
        invoiceHelper.accessor("number", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.number")} />,
          cell: (info) => <span className="font-medium whitespace-nowrap">{info.getValue()}</span>,
          meta: { label: t("columns.number"), card: "title" },
        }),
        invoiceHelper.accessor("date", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.date")} />,
          cell: (info) => <span className="whitespace-nowrap">{clock.shortDateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.date") },
        }),
        invoiceHelper.accessor((invoice) => invoice.lines.map((line) => line.test).join(", "), {
          id: "items",
          header: t("columns.items"),
          cell: (info) => (
            <ul className="flex flex-col text-sm">
              {info.row.original.lines.map((line) => (
                <li key={line.chargeId}>
                  {line.test} <span className="text-muted-foreground">{money(line.amount)}</span>
                </li>
              ))}
            </ul>
          ),
          enableSorting: false,
          meta: { label: t("columns.items") },
        }),
        invoiceHelper.accessor("total", {
          header: () => <span className="block text-right">{t("columns.total")}</span>,
          cell: (info) => <span className={`${right} font-medium`}>{money(info.getValue())}</span>,
          enableSorting: false,
          meta: { label: t("columns.total") },
        }),
        invoiceHelper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => {
            const invoice = info.row.original;
            return (
              <span className="flex flex-col gap-0.5">
                <Badge variant={statusTone(invoice.status === "balanced" ? "completed" : invoice.status === "issued" ? "pending" : invoice.status)} className="w-fit">
                  {isKnownStatus(invoice.status) ? t(`status.${invoice.status}`) : humanizeCode(invoice.status)}
                </Badge>
                {invoice.payment ? <span className="text-xs text-muted-foreground">{t("paidLine", { payment: invoice.payment, time: clock.shortDateTime(invoice.paidAt) })}</span> : null}
              </span>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.status"), card: "field" },
        }),
        invoiceHelper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => (
            <span className="flex flex-wrap justify-end gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setViewing(info.row.original)}>
                {t("view")}
              </Button>
              {info.row.original.status === "issued" ? (
                <Button type="button" size="sm" onClick={() => setPaying(info.row.original)}>
                  {t("markPaid")}
                </Button>
              ) : null}
            </span>
          ),
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" },
        }),
      ]),
    [t, clock, money],
  );
  const table = useDataTable({ columns, data: invoices, getRowId: orderId });

  if (invoices.length === 0) return <Empty text={t("empty")} />;

  return (
    <div className="flex flex-col gap-3">
      <DataTable table={table} label={t("title")} grid layoutKey="bill-invoices-layout" toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
            {/* The filters are in the address: the server reads and sends only the matching rows. */}
            <DataTableUrlFilters
              filters={[
                { kind: "range", param: "invoiceDate", title: t("columns.date") },
                { kind: "list", param: "invoiceStatus", title: t("columns.status"), options: INVOICE_STATUSES.map((status) => ({ value: status, label: t(`status.${status}`) })) },
              ]}
            />
          </DataTableToolbar>
        } />
      {viewing ? <InvoiceDialog key={viewing.id} invoice={viewing} patient={patient} money={money} onClose={() => setViewing(null)} /> : null}
      {paying ? <PayDialog key={paying.id} patientId={patientId} invoice={paying} actions={actions} onClose={() => setPaying(null)} /> : null}
    </div>
  );
}

/** One patient's billing at one desk: the orders or medicines to charge, the bill being made, and the invoices to collect. */
export function PatientBilling({ patientId, kind, patient, data, actions }: { patientId: string; kind: BillingKind; patient: InvoicePatient; data: PatientBillingData; actions: BillingActions }) {
  const t = useTranslations("billing.bill.tabs");
  // Each desk sees only its own charges and invoices.
  const charges = data.charges.filter((charge) => charge.kind === kind);
  const invoices = data.invoices.filter((invoice) => invoice.kinds.includes(kind));
  const onTheBill = charges.filter((charge) => charge.status === "planned").length;
  // Controlled, so the tab stays where the cashier is while the page is read again after each save.
  const [tab, setTab] = useState(onTheBill > 0 ? "charges" : "records");
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        {kind === "order" ? <TabsTrigger value="records">{t("orders", { count: data.orders.length })}</TabsTrigger> : <TabsTrigger value="records">{t("medicines", { count: data.medicines.length })}</TabsTrigger>}
        <TabsTrigger value="charges">{t("charges", { count: onTheBill })}</TabsTrigger>
        <TabsTrigger value="invoices">{t("invoices", { count: invoices.length })}</TabsTrigger>
      </TabsList>
      <TabsContent value="records">
        {kind === "order" ? (
          <OrdersTab patientId={patientId} orders={data.orders} actions={actions} onAdded={() => setTab("charges")} />
        ) : (
          <MedicinesTab patientId={patientId} medicines={data.medicines} actions={actions} onAdded={() => setTab("charges")} />
        )}
      </TabsContent>
      <TabsContent value="charges">
        <ChargesTab patientId={patientId} kind={kind} charges={charges} actions={actions} onIssued={() => setTab("invoices")} />
      </TabsContent>
      <TabsContent value="invoices">
        <InvoicesTab patientId={patientId} patient={patient} invoices={invoices} actions={actions} />
      </TabsContent>
    </Tabs>
  );
}
