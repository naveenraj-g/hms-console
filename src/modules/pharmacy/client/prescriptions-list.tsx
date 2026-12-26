"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { DispenseInput, Prescription } from "../entities/pharmacy";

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

  if (prescriptions.length === 0) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {problem ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("columns.medicine")}</TableHead>
              <TableHead>{t("columns.doctor")}</TableHead>
              <TableHead>{t("columns.prescribed")}</TableHead>
              <TableHead>{t("columns.units")}</TableHead>
              <TableHead>{t("columns.payment")}</TableHead>
              <TableHead>{t("columns.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {prescriptions.map((prescription) => {
              const paid = prescription.payment === "paid";
              return (
                <TableRow key={prescription.id}>
                  <TableCell className="max-w-72">
                    <span className="font-medium">{prescription.name}</span>
                    {prescription.dosage ? <span className="block text-xs text-muted-foreground">{prescription.dosage}</span> : null}
                  </TableCell>
                  <TableCell>{prescription.doctor || "-"}</TableCell>
                  <TableCell className="whitespace-nowrap">{clock.shortDateTime(prescription.orderedAt)}</TableCell>
                  <TableCell className="whitespace-nowrap">{prescription.quantity > 0 ? t("units", { count: prescription.quantity, unit: prescription.unit }) : <span className="text-muted-foreground">-</span>}</TableCell>
                  <TableCell>
                    <Badge variant={paid ? "success" : prescription.payment === "awaiting" ? "warning" : "outline"}>{t(`payment.${prescription.payment}`)}</Badge>
                  </TableCell>
                  <TableCell>
                    {prescription.dispensed ? (
                      <span className="flex flex-col gap-0.5">
                        <Badge variant="success" className="w-fit">
                          {t("handedOver")}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {[prescription.dispensed.by, clock.shortDateTime(prescription.dispensed.at)].filter(Boolean).join(", ")}
                        </span>
                      </span>
                    ) : (
                      <Button type="button" size="sm" disabled={busy || !paid} title={!paid ? t("afterPayment") : undefined} onClick={() => setConfirming(prescription)}>
                        {t("handOver")}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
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
