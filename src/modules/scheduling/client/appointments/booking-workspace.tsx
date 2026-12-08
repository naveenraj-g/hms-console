"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { buildAppointment, emptyFilters, filterDoctors, matchingSlots, withBookings, type Doctor, type DoctorFilters, type VisitType } from "../../entities/booking/directory";
import { appointmentPaths } from "../../entities/paths";
import { useAppointmentStore } from "./appointment-store";
import { BookingFilters } from "./booking-filters";
import { BookingPanel } from "./booking-panel";
import { ConfirmBookingDialog } from "./confirm-booking-dialog";
import { DoctorCard } from "./doctor-card";
import { useClinicFormat } from "./use-clinic-format";

/** The id and creation time of a new booking, read from the clock when it is made. */
const newStamp = () => ({ id: `demo-appt-${Date.now()}`, created: new Date().toISOString() });

/**
 * Book an appointment on one screen: filter the doctors, choose one (it stays selected beside the list), pick a day
 * and time, then confirm. Doctors and times are sample data from the server; bookings are kept in the browser tab.
 */
export function BookingWorkspace({ patient, today, dates, doctors }: { patient: { id: string; name: string }; today: string; dates: string[]; doctors: Doctor[] }) {
  const t = useTranslations("scheduling.appointments.book");
  const format = useClinicFormat();
  const router = useRouter();
  const booked = useAppointmentStore((state) => state.booked);
  const addAppointment = useAppointmentStore((state) => state.add);
  const panel = useRef<HTMLElement>(null);

  const [filters, setFilters] = useState<DoctorFilters>(emptyFilters);
  const [layout, setLayout] = useState<"cards" | "list">("cards");
  const [doctorId, setDoctorId] = useState("");
  const [pickedDate, setPickedDate] = useState("");
  const [slotId, setSlotId] = useState("");
  const [visitType, setVisitType] = useState<VisitType>("ROUTINE");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);

  const available = withBookings(doctors, booked, patient.id);

  const shown = filterDoctors(available, filters);
  const doctor = available.find((item) => item.id === doctorId) ?? null;
  const free = doctor ? matchingSlots(doctor, "", "") : [];
  // The day: the one picked in the panel, else the filtered day if this doctor is free then, else their next free day.
  const date = [pickedDate, filters.date].find((item) => item && free.some((slot) => slot.date === item)) ?? free[0]?.date ?? "";
  const slot = free.find((item) => item.id === slotId && item.date === date) ?? null;

  const selectDoctor = (id: string) => {
    if (id !== doctorId) {
      setDoctorId(id);
      setPickedDate("");
      setSlotId("");
    }
    // On a phone-sized screen the panel is below the list (not sticky): bring it into view.
    requestAnimationFrame(() => {
      if (panel.current && getComputedStyle(panel.current).position !== "sticky") panel.current.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const changeFilters = (next: DoctorFilters) => {
    if (next.date !== filters.date) {
      setPickedDate("");
      setSlotId("");
    }
    setFilters(next);
  };

  const confirm = () => {
    if (!doctor || !slot) return;
    addAppointment(buildAppointment({ ...newStamp(), patient, doctor, slot, visitType, reason }));
    setConfirming(false);
    toast.add({ type: "success", title: t("booked"), description: t("bookedDetail", { doctor: doctor.name, when: `${format.shortDate(slot.date)}, ${format.time(slot.date, slot.time)}` }) });
    router.push(appointmentPaths.patient(patient.id));
  };

  return (
    // The panel stays on the right whenever there is room for it, judged by the space this screen really has (so it
    // also holds when the page is zoomed): it gets slimmer first, and only a phone-sized width puts it underneath.
    <div className="@container/booking">
      <div className="grid items-start gap-4 @min-[34rem]/booking:grid-cols-[minmax(0,1fr)_16rem] @min-[56rem]/booking:grid-cols-[minmax(0,1fr)_22rem] @min-[56rem]/booking:gap-6">
        <div className="@container flex min-w-0 flex-col gap-4">
          <BookingFilters doctors={available} dates={dates} today={today} filters={filters} layout={layout} onFilters={changeFilters} onLayout={setLayout} />
          <p role="status" className="text-sm text-muted-foreground">
            {t("results", { count: shown.length })}
          </p>
          {shown.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <p className="font-medium">{t("noResults")}</p>
              <p className="text-sm text-muted-foreground">{t("noResultsHelp")}</p>
            </div>
          ) : (
            <ul className={cn("grid gap-3", layout === "cards" && "@xl:grid-cols-2")}>
              {shown.map((item) => (
                <li key={item.id} className="flex">
                  <DoctorCard doctor={item} layout={layout} date={filters.date} period={filters.period} selected={item.id === doctorId} onSelect={() => selectDoctor(item.id)} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Sticks below the shell's top bar (h-14), with the same gap above and below. */}
        <aside ref={panel} aria-label={t("panel.title")} className="min-w-0 scroll-mt-18 @min-[34rem]/booking:sticky @min-[34rem]/booking:top-18">
          <BookingPanel
            doctor={doctor}
            date={date}
            slot={slot}
            visitType={visitType}
            reason={reason}
            onDate={(next) => {
              setPickedDate(next);
              setSlotId("");
            }}
            onSlot={setSlotId}
            onVisitType={setVisitType}
            onReason={setReason}
            onBook={() => setConfirming(true)}
          />
        </aside>

        {doctor && slot ? (
          <ConfirmBookingDialog open={confirming} patientName={patient.name} doctor={doctor} slot={slot} visitType={visitType} reason={reason} onClose={() => setConfirming(false)} onConfirm={confirm} />
        ) : null}
      </div>
    </div>
  );
}
