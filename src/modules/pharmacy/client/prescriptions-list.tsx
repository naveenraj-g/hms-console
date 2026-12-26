"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { DispenseInput, Prescription } from "../entities/pharmacy";

const helper = createDataTableColumnHelper<Prescription>();
const getRowId = (row: Prescription) => row.id;

type Result = { serverError?: ActionError; validationErrors?: unknown } | undefined;
export interface PharmacyActions {
  dispense: (input: DispenseInput) => Promise<Result>;
}

/** The patient's active prescriptions: what to give, whether it is paid, and the button to hand it over (only once it is paid). */
export function PrescriptionsList({ patientId, prescriptions, actions }: { patientId: string; prescriptions: Prescription[]; actions: PharmacyActions }) {
  const t = useTranslations("pharmacy.prescriptions");
  const errors = useTranslations("errors");
  const clock = useDateTime();
  const router = useRouter();
  const [confirming, setConfirming] = useState<Prescription | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const dispense = (prescription: Prescription) =>
    start(async () => {
      const result = await actions.dispense({ patientId, requestId: prescription.id });
      const error = result?.serverError;
      if (error || result?.validationErrors) {
        const base = error ? (error.detail ?? errors(`codes.${error.code}`)) : t("failed");
        setProblem(error?.reference ? `${base} (${errors("form.reference", { reference: error.reference })})` : base);
        setConfirming(null);
        return;
      }
      setProblem(null);
      setConfirming(null);
      toast.add({ type: "success", title: t("done") });
      router.refresh();
    });

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.medicine")} />,
          cell: (info) => (
            <span className="block max-w-72">
              <span className="font-medium">{info.getValue()}</span>
              {info.row.original.dosage ? <span className="block text-xs text-muted-foreground">{info.row.original.dosage}</span> : null}
            </span>
          ),
          meta: { label: t("columns.medicine"), card: "title" },
        }),
        helper.accessor((row) => row.doctor, { id: "doctor", header: t("columns.doctor"), cell: (info) => info.getValue() || "-", enableSorting: false, meta: { label: t("columns.doctor") } }),
        helper.accessor("orderedAt", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.prescribed")} />,
          cell: (info) => <span className="whitespace-nowrap">{clock.shortDateTime(info.getValue())}</span>,
          sortFn: "basic",
          meta: { label: t("columns.prescribed") },
        }),
        helper.accessor("quantity", {
          header: t("columns.units"),
          cell: (info) => <span className="whitespace-nowrap">{info.getValue() > 0 ? t("units", { count: info.getValue(), unit: info.row.original.unit }) : <span className="text-muted-foreground">-</span>}</span>,
          enableSorting: false,
          meta: { label: t("columns.units") },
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
            const paid = prescription.payment === "paid";
            return prescription.dispensed ? (
              <span className="flex flex-col gap-0.5">
                <Badge variant="success" className="w-fit">
                  {t("handedOver")}
                </Badge>
                <span className="text-xs text-muted-foreground">{[prescription.dispensed.by, clock.shortDateTime(prescription.dispensed.at)].filter(Boolean).join(", ")}</span>
              </span>
            ) : (
              <Button type="button" size="sm" disabled={busy || !paid} title={!paid ? t("afterPayment") : undefined} onClick={() => setConfirming(prescription)}>
                {t("handOver")}
              </Button>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.status"), card: "footer" },
        }),
      ]),
    [t, clock, busy],
  );
  const table = useDataTable({ columns, data: prescriptions, getRowId });

  if (prescriptions.length === 0) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {problem ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
      <DataTable
        table={table}
        label={t("title")}
        grid
        toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />}
      />
      {confirming ? (
        <Dialog open onOpenChange={(open) => (!open && !busy ? setConfirming(null) : undefined)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("confirm.title", { medicine: confirming.name })}</DialogTitle>
              <DialogDescription>{t("confirm.description", { count: confirming.quantity, unit: confirming.unit })}</DialogDescription>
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
