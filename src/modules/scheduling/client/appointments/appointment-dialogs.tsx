"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  CANCEL_REASONS,
  VISIT_TYPES,
  cancelAppointment,
  matchingSlots,
  rescheduleAppointment,
  toAppointmentView,
  updateAppointmentDetails,
  withBookings,
  type CancelReason,
  type Doctor,
  type VisitType,
} from "../../entities/booking/directory";
import type { Appointment } from "../../entities/booking/fhir";
import { useAppointmentStore } from "./appointment-store";
import { SlotPicker } from "./slot-picker";
import { useClinicFormat } from "./use-clinic-format";

/**
 * The small changes to an upcoming appointment, each in its own dialog. Render one only while it is open, so it
 * starts from the appointment as it is now.
 */

function AppointmentDialog({ title, description, onClose, children, footer }: { title: string; description: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-4">{children}</div>
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** "Dr. X, Wed 9 Dec, 10:00 am": which appointment is being changed. */
function useSummary(appointment: Appointment) {
  const format = useClinicFormat();
  const view = toAppointmentView(appointment);
  const date = view.start.slice(0, 10);
  return `${view.doctor}, ${format.shortDate(date)}, ${format.time(date, view.start.slice(11, 16))}`;
}

const field = "flex flex-col gap-1.5 text-sm font-medium";

/**
 * A new day and time with the same doctor. The doctor is deliberately not changeable here: seeing another doctor is
 * a cancellation and a new booking, so both stay on record.
 */
export function RescheduleDialog({ appointment, doctors, onClose }: { appointment: Appointment; doctors: Doctor[]; onClose: () => void }) {
  const t = useTranslations("scheduling.appointments.list");
  const summary = useSummary(appointment);
  const { booked, replace } = useAppointmentStore();
  const current = toAppointmentView(appointment);

  // Its own time does not count against it.
  const doctor = withBookings(doctors, booked, current.patientId, appointment.id).find((item) => item.practitionerId === current.practitionerId);
  const [pickedDate, setPickedDate] = useState(current.start.slice(0, 10));
  const [slotId, setSlotId] = useState("");

  const free = doctor ? matchingSlots(doctor, "", "") : [];
  const date = free.some((item) => item.date === pickedDate) ? pickedDate : (free[0]?.date ?? "");
  const slot = free.find((item) => item.id === slotId && item.date === date) ?? null;
  const unchanged = !slot || appointment.slot?.[0]?.reference === `Slot/${slot.id}`;

  const save = () => {
    if (!doctor || !slot) return;
    replace(rescheduleAppointment(appointment, doctor, slot));
    toast.add({ type: "success", title: t("reschedule.done") });
    onClose();
  };

  return (
    <AppointmentDialog
      title={t("reschedule.title")}
      description={t("reschedule.description", { appointment: summary })}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button type="button" disabled={unchanged} onClick={save}>
            {t("reschedule.save")}
          </Button>
        </>
      }
    >
      {doctor ? (
        <SlotPicker
          doctor={doctor}
          date={date}
          slotId={slot?.id ?? ""}
          onDate={(next) => {
            setPickedDate(next);
            setSlotId("");
          }}
          onSlot={setSlotId}
        />
      ) : null}
      <p className="text-xs text-muted-foreground">{t("reschedule.otherDoctor")}</p>
    </AppointmentDialog>
  );
}

export function EditDetailsDialog({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const t = useTranslations("scheduling.appointments.list");
  const tb = useTranslations("scheduling.appointments.book");
  const summary = useSummary(appointment);
  const replace = useAppointmentStore((state) => state.replace);
  const [visitType, setVisitType] = useState<VisitType>(() => toAppointmentView(appointment).visitType);
  const [reason, setReason] = useState(() => toAppointmentView(appointment).reason);

  const save = () => {
    replace(updateAppointmentDetails(appointment, visitType, reason));
    toast.add({ type: "success", title: t("edit.done") });
    onClose();
  };

  return (
    <AppointmentDialog
      title={t("edit.title")}
      description={summary}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button type="button" onClick={save}>
            {t("edit.save")}
          </Button>
        </>
      }
    >
      <label className={field}>
        {tb("panel.visitType")}
        <NativeSelect value={visitType} className="w-full font-normal" onChange={(event) => setVisitType(event.target.value as VisitType)}>
          {VISIT_TYPES.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {tb(`visit.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <label className={field}>
        {tb("panel.reason")}
        <Textarea value={reason} maxLength={300} placeholder={tb("panel.reasonPlaceholder")} className="font-normal" onChange={(event) => setReason(event.target.value)} />
      </label>
    </AppointmentDialog>
  );
}

export function CancelAppointmentDialog({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const t = useTranslations("scheduling.appointments.list");
  const summary = useSummary(appointment);
  const replace = useAppointmentStore((state) => state.replace);
  const [reason, setReason] = useState<CancelReason>("pat");

  const cancel = () => {
    replace(cancelAppointment(appointment, reason));
    toast.add({ type: "success", title: t("cancel.done") });
    onClose();
  };

  return (
    <AppointmentDialog
      title={t("cancel.title")}
      description={t("cancel.description", { appointment: summary })}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel.keep")}
          </Button>
          <Button type="button" variant="destructive" onClick={cancel}>
            {t("cancel.confirm")}
          </Button>
        </>
      }
    >
      <label className={field}>
        {t("cancel.reason")}
        <NativeSelect value={reason} className="w-full font-normal" onChange={(event) => setReason(event.target.value as CancelReason)}>
          {CANCEL_REASONS.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`cancel.reasons.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
    </AppointmentDialog>
  );
}
