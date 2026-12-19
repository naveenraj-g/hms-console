"use client";

import { humanizeCode } from "@/modules/shared/entities/humanize";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Doctor, DoctorSlot, VisitType } from "../../entities/booking/directory";
import { useClinicFormat } from "./use-clinic-format";

/** Everything about the appointment, to read back to the patient before it is booked. */
export function ConfirmBookingDialog({
  open,
  patientName,
  doctor,
  slot,
  visitType,
  reason,
  onClose,
  onConfirm,
}: {
  open: boolean;
  patientName: string;
  doctor: Doctor;
  slot: DoctorSlot;
  visitType: VisitType;
  reason: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("scheduling.appointments.book");
  const format = useClinicFormat();
  const rows: [string, string][] = [
    [t("confirm.patient"), patientName],
    [t("confirm.doctor"), doctor.name],
    [t("confirm.specialty"), doctor.specialtyName],
    [t("confirm.date"), format.longDate(slot.date)],
    [t("confirm.time"), `${format.time(slot.date, slot.time)} (${t("confirm.minutes", { count: doctor.slotMinutes })})`],
    [t("confirm.place"), doctor.location],
    [t("confirm.visit"), humanizeCode(visitType)],
    [t("confirm.reason"), reason.trim() || t("confirm.noReason")],
  ];

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("confirm.title")}</DialogTitle>
          <DialogDescription>{t("confirm.description")}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("confirm.back")}
          </Button>
          <Button type="button" onClick={onConfirm}>
            {t("confirm.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
