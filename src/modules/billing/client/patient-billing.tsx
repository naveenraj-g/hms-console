"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import type { ActionError } from "@/modules/shared/entities/errors";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  CURRENCY,
  PAYMENT_METHODS,
  type AddMedicinesToBillInput,
  type AddToBillInput,
  type BillMedicine,
  type BillOrder,
  type BillState,
  type Charge,
  type GenerateInvoiceInput,
  type Invoice,
  type MarkPaidInput,
  type PatientBilling as PatientBillingData,
  type RemoveChargeInput,
  type SetPriceInput,
} from "../entities/billing";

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

  if (orders.length === 0) return <Empty text={t("empty")} />;

  const toggle = (id: string, on: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      <Problem text={problem} />
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <span className="sr-only">{t("columns.select")}</span>
              </TableHead>
              <TableHead>{t("columns.test")}</TableHead>
              <TableHead>{t("columns.kind")}</TableHead>
              <TableHead>{t("columns.doctor")}</TableHead>
              <TableHead>{t("columns.ordered")}</TableHead>
              <TableHead className="text-right">{t("columns.price")}</TableHead>
              <TableHead>{t("columns.state")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <Checkbox aria-label={order.test} disabled={!canCharge(order) || busy} checked={chosen.has(order.id)} onCheckedChange={(on) => toggle(order.id, on === true)} />
                </TableCell>
                <TableCell className="font-medium">{order.test}</TableCell>
                <TableCell>{t(`kind.${order.kind}`)}</TableCell>
                <TableCell>{order.doctor || "-"}</TableCell>
                <TableCell className="whitespace-nowrap">{clock.shortDateTime(order.orderedAt)}</TableCell>
                <TableCell className="text-right whitespace-nowrap">{order.price ? money(order.price.amount) : <span className="text-muted-foreground">{t("noPrice")}</span>}</TableCell>
                <TableCell>
                  <Badge variant={order.state === "paid" ? "success" : order.state === "not-charged" ? "outline" : "info"}>{t(`state.${order.state satisfies BillState}`)}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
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

/** The prescribed medicines: choose them, say how many units each, and add them to the bill (price per unit from the clinic's price file). */
function MedicinesTab({ patientId, medicines, actions, onAdded }: { patientId: string; medicines: BillMedicine[]; actions: BillingActions; onAdded: () => void }) {
  const t = useTranslations("billing.bill.medicines");
  const clock = useDateTime();
  const money = useMoney();
  const { run, busy, problem, saving } = useRun();
  // The units typed for each chosen medicine; a medicine is chosen when it has an entry.
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState(false);
  const canCharge = (medicine: BillMedicine) => medicine.state === "not-charged" && medicine.price !== null;

  if (medicines.length === 0) return <Empty text={t("empty")} />;

  const toggle = (id: string, on: boolean) =>
    setChosen((current) => {
      const next = { ...current };
      if (on) next[id] = "1";
      else delete next[id];
      return next;
    });
  const ids = Object.keys(chosen);
  const add = () => {
    const items = ids.map((requestId) => ({ requestId, quantity: Number(chosen[requestId]) }));
    if (items.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000)) return setMissing(true);
    setMissing(false);
    run(() => actions.addMedicinesToBill({ patientId, items }), t("added"), () => {
      setChosen({});
      onAdded();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      <Problem text={missing ? t("quantityRequired") : problem} />
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <span className="sr-only">{t("columns.select")}</span>
              </TableHead>
              <TableHead>{t("columns.medicine")}</TableHead>
              <TableHead>{t("columns.dosage")}</TableHead>
              <TableHead>{t("columns.doctor")}</TableHead>
              <TableHead>{t("columns.ordered")}</TableHead>
              <TableHead className="text-right">{t("columns.price")}</TableHead>
              <TableHead>{t("columns.units")}</TableHead>
              <TableHead>{t("columns.state")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {medicines.map((medicine) => (
              <TableRow key={medicine.id}>
                <TableCell>
                  <Checkbox aria-label={medicine.name} disabled={!canCharge(medicine) || busy} checked={medicine.id in chosen} onCheckedChange={(on) => toggle(medicine.id, on === true)} />
                </TableCell>
                <TableCell className="font-medium">{medicine.name}</TableCell>
                <TableCell className="max-w-64 text-sm text-muted-foreground">{medicine.dosage || "-"}</TableCell>
                <TableCell>{medicine.doctor || "-"}</TableCell>
                <TableCell className="whitespace-nowrap">{clock.shortDateTime(medicine.orderedAt)}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {medicine.price ? t("perUnit", { price: money(medicine.price.amount), unit: medicine.price.unit || t("unit") }) : <span className="text-muted-foreground">{t("noPrice")}</span>}
                </TableCell>
                <TableCell>
                  {medicine.id in chosen ? (
                    <Input
                      aria-label={t("unitsLabel", { medicine: medicine.name })}
                      className="w-20"
                      inputMode="numeric"
                      value={chosen[medicine.id]}
                      disabled={busy}
                      onChange={(event) => setChosen((current) => ({ ...current, [medicine.id]: event.target.value.replace(/\D/g, "").slice(0, 4) }))}
                    />
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={medicine.state === "paid" ? "success" : medicine.state === "not-charged" ? "outline" : "info"}>{t(`state.${medicine.state satisfies BillState}`)}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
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

function ChargesTab({ patientId, charges, actions, onIssued }: { patientId: string; charges: Charge[]; actions: BillingActions; onIssued: () => void }) {
  const t = useTranslations("billing.bill.charges");
  const money = useMoney();
  const { run, busy, problem, saving } = useRun();
  const [editing, setEditing] = useState<Charge | null>(null);
  const open = charges.filter((charge) => charge.status === "planned");

  if (open.length === 0) return <Empty text={t("empty")} />;
  const total = open.reduce((sum, charge) => sum + charge.amount, 0);

  return (
    <div className="flex flex-col gap-3">
      <Problem text={problem} />
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("columns.test")}</TableHead>
              <TableHead className="text-right">{t("columns.listPrice")}</TableHead>
              <TableHead className="text-right">{t("columns.amount")}</TableHead>
              <TableHead>{t("columns.reason")}</TableHead>
              <TableHead className="w-0">
                <span className="sr-only">{t("columns.actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {open.map((charge) => (
              <TableRow key={charge.id}>
                <TableCell className="font-medium">
                  {charge.test}
                  {charge.kind === "medicine" ? <span className="block text-xs font-normal text-muted-foreground">{t("quantity", { count: charge.quantity, unit: charge.unit })}</span> : null}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap text-muted-foreground">{money(charge.listAmount)}</TableCell>
                <TableCell className="text-right whitespace-nowrap font-medium">{money(charge.amount)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{charge.reason || "-"}</TableCell>
                <TableCell>
                  <span className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setEditing(charge)}>
                      {t("edit")}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => run(() => actions.removeCharge({ patientId, chargeId: charge.id }), t("removed"))}>
                      {t("remove")}
                    </Button>
                  </span>
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="font-semibold">{t("total")}</TableCell>
              <TableCell />
              <TableCell className="text-right text-base font-semibold whitespace-nowrap">{money(total)}</TableCell>
              <TableCell colSpan={2} />
            </TableRow>
          </TableBody>
        </Table>
      </div>
      <div>
        <Button type="button" disabled={busy} onClick={() => run(() => actions.generateInvoice({ patientId }), t("generated"), onIssued)}>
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

function InvoicesTab({ patientId, invoices, actions }: { patientId: string; invoices: Invoice[]; actions: BillingActions }) {
  const t = useTranslations("billing.bill.invoices");
  const clock = useDateTime();
  const money = useMoney();
  const [paying, setPaying] = useState<Invoice | null>(null);

  if (invoices.length === 0) return <Empty text={t("empty")} />;

  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("columns.number")}</TableHead>
            <TableHead>{t("columns.date")}</TableHead>
            <TableHead>{t("columns.items")}</TableHead>
            <TableHead className="text-right">{t("columns.total")}</TableHead>
            <TableHead>{t("columns.status")}</TableHead>
            <TableHead className="w-0">
              <span className="sr-only">{t("columns.actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell className="font-medium whitespace-nowrap">{invoice.number}</TableCell>
              <TableCell className="whitespace-nowrap">{clock.shortDateTime(invoice.date)}</TableCell>
              <TableCell>
                <ul className="flex flex-col text-sm">
                  {invoice.lines.map((line) => (
                    <li key={line.chargeId}>
                      {line.test} <span className="text-muted-foreground">{money(line.amount)}</span>
                    </li>
                  ))}
                </ul>
              </TableCell>
              <TableCell className="text-right font-medium whitespace-nowrap">{money(invoice.total)}</TableCell>
              <TableCell>
                <span className="flex flex-col gap-0.5">
                  <Badge variant={statusTone(invoice.status === "balanced" ? "completed" : invoice.status === "issued" ? "pending" : invoice.status)}>
                    {isKnownStatus(invoice.status) ? t(`status.${invoice.status}`) : humanizeCode(invoice.status)}
                  </Badge>
                  {invoice.payment ? <span className="text-xs text-muted-foreground">{t("paidLine", { payment: invoice.payment, time: clock.shortDateTime(invoice.paidAt) })}</span> : null}
                </span>
              </TableCell>
              <TableCell>
                {invoice.status === "issued" ? (
                  <Button type="button" size="sm" onClick={() => setPaying(invoice)}>
                    {t("markPaid")}
                  </Button>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {paying ? <PayDialog key={paying.id} patientId={patientId} invoice={paying} actions={actions} onClose={() => setPaying(null)} /> : null}
    </div>
  );
}

/** One patient's billing: the orders to charge, the bill being made, and the invoices to collect. */
export function PatientBilling({ patientId, data, actions }: { patientId: string; data: PatientBillingData; actions: BillingActions }) {
  const t = useTranslations("billing.bill.tabs");
  const onTheBill = data.charges.filter((charge) => charge.status === "planned").length;
  // Controlled, so the tab stays where the cashier is while the page is read again after each save.
  const [tab, setTab] = useState(onTheBill > 0 ? "charges" : "orders");
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="orders">{t("orders", { count: data.orders.length })}</TabsTrigger>
        <TabsTrigger value="medicines">{t("medicines", { count: data.medicines.length })}</TabsTrigger>
        <TabsTrigger value="charges">{t("charges", { count: onTheBill })}</TabsTrigger>
        <TabsTrigger value="invoices">{t("invoices", { count: data.invoices.length })}</TabsTrigger>
      </TabsList>
      <TabsContent value="orders">
        <OrdersTab patientId={patientId} orders={data.orders} actions={actions} onAdded={() => setTab("charges")} />
      </TabsContent>
      <TabsContent value="medicines">
        <MedicinesTab patientId={patientId} medicines={data.medicines} actions={actions} onAdded={() => setTab("charges")} />
      </TabsContent>
      <TabsContent value="charges">
        <ChargesTab patientId={patientId} charges={data.charges} actions={actions} onIssued={() => setTab("invoices")} />
      </TabsContent>
      <TabsContent value="invoices">
        <InvoicesTab patientId={patientId} invoices={data.invoices} actions={actions} />
      </TabsContent>
    </Tabs>
  );
}
