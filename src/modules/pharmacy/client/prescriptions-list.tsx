"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, DataTableUrlFilters, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import type { ActionError } from "@/modules/shared/entities/errors";
import { DECISION_FILTERS, PAYMENT_FILTER_STATES, type DispenseInput, type PrepareInput, type PrepareOutcome, type Prescription, type PrescriptionPatient } from "../entities/pharmacy";
import { PrescriptionDialog } from "./prescription-dialog";

const helper = createDataTableColumnHelper<Prescription>();
const getRowId = (row: Prescription) => row.id;
const OUTCOMES = ["prepare", "hold", "decline"] as const satisfies readonly PrepareOutcome[];

type Result = { serverError?: ActionError; validationErrors?: unknown } | undefined;
export interface PharmacyActions {
  dispense: (input: DispenseInput) => Promise<Result>;
  prepare: (input: PrepareInput) => Promise<Result>;
}

/**
 * The patient's active prescriptions. The pharmacist first decides what can be given (a quantity, a hold or a decline: the
 * MedicationDispense); the billing desk charges exactly that quantity; the pharmacist hands it over once it is paid.
 */
export function PrescriptionsList({ patientId, patient, prescriptions, actions }: { patientId: string; patient: PrescriptionPatient; prescriptions: Prescription[]; actions: PharmacyActions }) {
  const t = useTranslations("pharmacy.prescriptions");
  const errors = useTranslations("errors");
  const clock = useDateTime();
  const router = useRouter();
  const [confirming, setConfirming] = useState<Prescription | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [preparing, setPreparing] = useState<Prescription | null>(null);
  const [outcome, setOutcome] = useState<PrepareOutcome>("prepare");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  // The medicines the prescription paper is made for: none to start with, the pharmacist ticks the ones that go on it.
  const [chosen, setChosen] = useState<Set<string>>(() => new Set());
  const [viewing, setViewing] = useState(false);
  const toggle = (id: string, on: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const allChosen = prescriptions.length > 0 && prescriptions.every((item) => chosen.has(item.id));

  const describe = (result: Result): string | null => {
    const error = result?.serverError;
    if (!error && !result?.validationErrors) return null;
    const base = error ? (error.detail ?? errors(`codes.${error.code}`)) : t("failed");
    return error?.reference ? `${base} (${errors("form.reference", { reference: error.reference })})` : base;
  };

  const dispense = (prescription: Prescription) =>
    start(async () => {
      const failure = describe(await actions.dispense({ patientId, requestId: prescription.id }));
      setConfirming(null);
      if (failure) return setProblem(failure);
      setProblem(null);
      toast.add({ type: "success", title: t("done") });
      router.refresh();
    });

  const openPrepare = (prescription: Prescription) => {
    const current = prescription.dispense;
    setOutcome(current?.status === "declined" ? "decline" : current?.status === "on-hold" ? "hold" : "prepare");
    // The pharmacist starts from what the doctor asked for and lowers it when stock is short.
    setQuantity(current && current.quantity > 0 ? String(current.quantity) : prescription.requestedQuantity > 0 ? String(prescription.requestedQuantity) : "");
    setReason(current?.reason ?? "");
    setFormError(null);
    setPreparing(prescription);
  };

  const prepare = (prescription: Prescription) => {
    const units = Number(quantity);
    if (outcome === "prepare" && (!Number.isInteger(units) || units < 1 || units > 1000)) return setFormError(t("prepare.quantityRequired"));
    if (outcome !== "prepare" && !reason.trim()) return setFormError(t("prepare.reasonRequired"));
    setFormError(null);
    start(async () => {
      const failure = describe(
        await actions.prepare({ patientId, requestId: prescription.id, outcome, ...(outcome === "prepare" && { quantity: units }), reason: reason.trim() }),
      );
      if (failure) return setFormError(failure);
      setPreparing(null);
      toast.add({ type: "success", title: t("prepare.done") });
      router.refresh();
    });
  };

  const columns = useMemo(
    () =>
      helper.columns([
        helper.display({
          id: "select",
          header: () => (
            <Checkbox
              aria-label={t("selectAll")}
              checked={allChosen}
              onCheckedChange={(on) => setChosen(on === true ? new Set(prescriptions.map((item) => item.id)) : new Set())}
            />
          ),
          cell: (info) => <Checkbox aria-label={info.row.original.name} checked={chosen.has(info.row.original.id)} onCheckedChange={(on) => toggle(info.row.original.id, on === true)} />,
          enableSorting: false,
          enableHiding: false,
          meta: { label: t("columns.select"), card: "field" },
        }),
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.medicine")} />,
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
          meta: { label: t("columns.medicine"), card: "title" },
        }),
        helper.accessor((row) => row.dosage, {
          id: "dosage",
          header: t("columns.dosage"),
          cell: (info) => <span className="block w-72 max-w-full whitespace-normal wrap-break-word text-sm text-muted-foreground">{info.getValue() || "-"}</span>,
          enableSorting: false,
          meta: { label: t("columns.dosage") },
        }),
        helper.accessor((row) => row.doctor, { id: "doctor", header: t("columns.doctor"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.doctor") } }),
        helper.accessor("orderedAt", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.prescribed")} />,
          cell: (info) => <span className="whitespace-nowrap">{clock.shortDateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.prescribed") },
        }),
        helper.display({
          id: "asked",
          header: t("columns.asked"),
          cell: (info) => {
            const row = info.row.original;
            return row.requestedQuantity > 0 ? <span className="whitespace-nowrap">{t("units", { count: row.requestedQuantity, unit: row.requestedUnit || row.unit })}</span> : <span className="text-muted-foreground">-</span>;
          },
          enableSorting: false,
          meta: { label: t("columns.asked"), card: "field" },
        }),
        helper.display({
          id: "decision",
          header: t("columns.decision"),
          cell: (info) => {
            const row = info.row.original;
            const dispense = row.dispense;
            if (!dispense) return <span className="text-muted-foreground">{t("notPrepared")}</span>;
            return (
              <span className="flex flex-col gap-0.5">
                <Badge variant={dispense.status === "completed" ? "success" : dispense.status === "preparation" ? "info" : dispense.status === "on-hold" ? "warning" : "outline"} className="w-fit">
                  {t(`dispenseStatus.${dispense.status}`)}
                </Badge>
                {dispense.quantity > 0 ? <span className="whitespace-nowrap text-xs">{t("units", { count: dispense.quantity, unit: dispense.unit || row.unit })}</span> : null}
                {dispense.reason ? <span className="block w-48 max-w-full whitespace-normal wrap-break-word text-xs text-muted-foreground">{dispense.reason}</span> : null}
              </span>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.decision"), card: "field" },
        }),
        helper.accessor("payment", {
          header: t("columns.payment"),
          cell: (info) => <Badge variant={info.getValue() === "paid" ? "success" : info.getValue() === "awaiting" ? "warning" : "outline"}>{t(`payment.${info.getValue()}`)}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.payment"), card: "field" },
        }),
        helper.display({
          id: "actions",
          header: t("columns.status"),
          cell: (info) => {
            const prescription = info.row.original;
            const current = prescription.dispense;
            if (current?.status === "completed") {
              return (
                <span className="flex flex-col gap-0.5">
                  <Badge variant="success" className="w-fit">
                    {t("handedOver")}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{[current.by, clock.shortDateTime(current.handedOverAt)].filter(Boolean).join(", ")}</span>
                </span>
              );
            }
            const paid = prescription.payment === "paid";
            return (
              <span className="flex flex-wrap gap-2">
                {/* The decision can change until the billing desk charges it. */}
                {prescription.payment === "not-billed" ? (
                  <Button type="button" size="sm" variant={current ? "outline" : "default"} disabled={busy} onClick={() => openPrepare(prescription)}>
                    {current ? t("change") : t("prepareButton")}
                  </Button>
                ) : null}
                {current?.status === "preparation" ? (
                  <Button type="button" size="sm" disabled={busy || !paid} title={!paid ? t("afterPayment") : undefined} onClick={() => setConfirming(prescription)}>
                    {t("handOver")}
                  </Button>
                ) : null}
              </span>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.status"), card: "footer" },
        }),
      ]),
    [t, clock, busy, chosen, allChosen, prescriptions],
  );
  const table = useDataTable({ columns, data: prescriptions, getRowId, initialColumnVisibility: { dosage: false } });

  if (prescriptions.length === 0) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {problem ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
      <DataTable table={table} label={t("title")} grid toolbar={
          <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
            {/* The filters are in the address: the server reads and sends only the matching prescriptions. */}
            <DataTableUrlFilters
              filters={[
                { kind: "range", param: "prescribed", title: t("columns.prescribed") },
                { kind: "list", param: "decision", title: t("columns.decision"), options: DECISION_FILTERS.map((value) => ({ value, label: value === "not-prepared" ? t("notPrepared") : t(`dispenseStatus.${value}`) })) },
                { kind: "list", param: "payment", title: t("columns.payment"), options: PAYMENT_FILTER_STATES.map((value) => ({ value, label: t(`payment.${value}`) })) },
              ]}
            />
          </DataTableToolbar>
        } />
      <div>
        <Button type="button" disabled={chosen.size === 0} onClick={() => setViewing(true)}>
          {t("viewPrescription", { count: chosen.size })}
        </Button>
      </div>
      {viewing ? <PrescriptionDialog patient={patient} items={prescriptions.filter((item) => chosen.has(item.id))} onClose={() => setViewing(false)} /> : null}
      {preparing ? (
        <Dialog open onOpenChange={(open) => (!open && !busy ? setPreparing(null) : undefined)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("prepare.title", { medicine: preparing.name })}</DialogTitle>
              <DialogDescription>{[preparing.dosage ? t("prepare.asked", { dosage: preparing.dosage }) : t("prepare.description"), preparing.requestedQuantity > 0 ? t("requested", { count: preparing.requestedQuantity, unit: preparing.requestedUnit }) : ""].filter(Boolean).join(" ")}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4">
              <div role="group" aria-label={t("prepare.outcome")} className="flex flex-wrap gap-2">
                {OUTCOMES.map((option) => (
                  <Button key={option} type="button" size="sm" variant={outcome === option ? "default" : "outline"} aria-pressed={outcome === option} disabled={busy} onClick={() => setOutcome(option)}>
                    {t(`prepare.outcomes.${option}`)}
                  </Button>
                ))}
              </div>
              {outcome === "prepare" ? (
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  {t("prepare.quantity")}
                  <Input className="w-32" inputMode="numeric" value={quantity} disabled={busy} onChange={(event) => setQuantity(event.target.value.replace(/\D/g, "").slice(0, 4))} />
                </label>
              ) : null}
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {outcome === "prepare" ? t("prepare.noteOptional") : t("prepare.reason")}
                <Textarea value={reason} maxLength={300} disabled={busy} onChange={(event) => setReason(event.target.value)} />
              </label>
              {formError ? (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setPreparing(null)}>
                {t("confirm.cancel")}
              </Button>
              <Button type="button" disabled={busy} onClick={() => prepare(preparing)}>
                {busy ? t("saving") : t("prepare.save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
      {confirming ? (
        <Dialog open onOpenChange={(open) => (!open && !busy ? setConfirming(null) : undefined)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("confirm.title", { medicine: confirming.name })}</DialogTitle>
              <DialogDescription>{t("confirm.description", { count: confirming.dispense?.quantity ?? 0, unit: confirming.unit })}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setConfirming(null)}>
                {t("confirm.cancel")}
              </Button>
              <Button type="button" disabled={busy} onClick={() => dispense(confirming)}>
                {busy ? t("saving") : t("confirm.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
