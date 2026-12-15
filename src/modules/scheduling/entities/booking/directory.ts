import { CLINIC_TIME_ZONE } from "@/modules/shared/entities/clinic-time";
import type { Appointment, AppointmentStatus, CodeableConcept } from "./fhir";

export { CLINIC_TIME_ZONE };

/** What the booking screens work with: flat, ready to draw, made from the FHIR resources. */

/** The clinic time zone's offset, for writing FHIR instants. */
const CLINIC_OFFSET = "+05:30";

/** FHIR instant for a clinic date ("2026-12-09") and time ("09:30"). */
export const clinicInstant = (date: string, time: string) => `${date}T${time}:00${CLINIC_OFFSET}`;

/** The clinic's calendar date at a moment in time. */
export const clinicDate = (moment: number | string) => new Date(new Date(moment).getTime() + 330 * 60_000).toISOString().slice(0, 10);

export const addMinutes = (instant: string, minutes: number) => {
  const time = new Date(new Date(instant).getTime() + (330 + minutes) * 60_000).toISOString().slice(11, 16);
  return clinicInstant(clinicDate(new Date(instant).getTime() + minutes * 60_000), time);
};

export interface DoctorSlot {
  id: string;
  date: string;
  time: string;
  free: boolean;
}

export interface Doctor {
  /** PractitionerRole id: the doctor in one speciality at one place. */
  id: string;
  practitionerId: string;
  name: string;
  qualification: string;
  gender: "male" | "female";
  languages: string[];
  specialty: CodeableConcept;
  specialtyName: string;
  category: string;
  locationId: string;
  location: string;
  practisingSince: number;
  slotMinutes: number;
  slots: DoctorSlot[];
}

export const PERIODS = ["morning", "afternoon", "evening"] as const;
export type Period = (typeof PERIODS)[number];

export const periodOf = (time: string): Period => (time < "12:00" ? "morning" : time < "16:00" ? "afternoon" : "evening");

export const VISIT_TYPES = ["WALKIN", "ROUTINE", "FOLLOWUP", "CHECKUP"] as const;
export type VisitType = (typeof VISIT_TYPES)[number];

/** Codes of FHIR's appointment-cancellation-reason system: patient, provider, booked by mistake, other. */
export const CANCEL_REASONS = ["pat", "prov", "oth-err", "other"] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];

export interface DoctorFilters {
  search: string;
  category: string;
  specialty: string;
  gender: string;
  language: string;
  /** A clinic date, or "" for any day. */
  date: string;
  /** A period of the day, or "" for any time. */
  period: Period | "";
}

export const emptyFilters: DoctorFilters = { search: "", category: "", specialty: "", gender: "", language: "", date: "", period: "" };

/** The free times of a doctor that fit the chosen day and time of day. */
export const matchingSlots = (doctor: Doctor, date: string, period: Period | "") =>
  doctor.slots.filter((slot) => slot.free && (!date || slot.date === date) && (!period || periodOf(slot.time) === period));

export function filterDoctors(doctors: Doctor[], filters: DoctorFilters): Doctor[] {
  const search = filters.search.trim().toLowerCase();
  return doctors.filter(
    (doctor) =>
      (!search || `${doctor.name} ${doctor.specialtyName} ${doctor.qualification}`.toLowerCase().includes(search)) &&
      (!filters.category || doctor.category === filters.category) &&
      (!filters.specialty || doctor.specialtyName === filters.specialty) &&
      (!filters.gender || doctor.gender === filters.gender) &&
      (!filters.language || doctor.languages.includes(filters.language)) &&
      matchingSlots(doctor, filters.date, filters.period).length > 0,
  );
}

export const visitTypeConcept = (visitType: VisitType) => ({ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0276", code: visitType }] });

/**
 * The doctors' times with the appointments already booked taken out: a booked time is gone, and a patient cannot be
 * in two places at once. `ignoreId` is the appointment being moved. Cancelled appointments take no time.
 */
export function withBookings(doctors: Doctor[], appointments: Appointment[], patientId: string, ignoreId?: string): Doctor[] {
  const active = appointments.filter((item) => item.status === "booked" && item.id !== ignoreId);
  const takenSlots = new Set(active.flatMap((item) => item.slot?.map((ref) => ref.reference) ?? []));
  const own = active
    .filter((item) => item.participant.some((p) => p.actor.reference === `Patient/${patientId}`))
    .map((item) => ({ from: Date.parse(item.start), to: Date.parse(item.end) }));
  return doctors.map((doctor) => ({
    ...doctor,
    slots: doctor.slots.map((slot) => {
      if (!slot.free) return slot;
      const start = Date.parse(clinicInstant(slot.date, slot.time));
      const clash = own.some(({ from, to }) => start < to && from < start + doctor.slotMinutes * 60_000);
      return clash || takenSlots.has(`Slot/${slot.id}`) ? { ...slot, free: false } : slot;
    }),
  }));
}

export function buildAppointment({
  id,
  patient,
  doctor,
  slot,
  visitType,
  reason,
  created,
  status = "booked",
}: {
  id: string;
  patient: { id: string; name: string };
  doctor: Doctor;
  slot: DoctorSlot;
  visitType: VisitType;
  reason: string;
  created: string;
  status?: AppointmentStatus;
}): Appointment {
  const start = clinicInstant(slot.date, slot.time);
  return {
    resourceType: "Appointment",
    id,
    status,
    serviceCategory: [{ text: doctor.category }],
    specialty: [doctor.specialty],
    appointmentType: visitTypeConcept(visitType),
    ...(reason.trim() ? { reasonCode: [{ text: reason.trim() }] } : {}),
    start,
    end: addMinutes(start, doctor.slotMinutes),
    minutesDuration: doctor.slotMinutes,
    slot: [{ reference: `Slot/${slot.id}` }],
    created,
    participant: [
      { actor: { reference: `Patient/${patient.id}`, display: patient.name }, required: "required", status: "accepted" },
      { actor: { reference: `Practitioner/${doctor.practitionerId}`, display: doctor.name }, required: "required", status: "accepted" },
      { actor: { reference: `Location/${doctor.locationId}`, display: doctor.location }, required: "required", status: "accepted" },
    ],
  };
}

/** The same appointment, with the same doctor, at another time. */
export function rescheduleAppointment(appointment: Appointment, doctor: Doctor, slot: DoctorSlot): Appointment {
  const view = toAppointmentView(appointment);
  const patient = actor(appointment, "Patient")!;
  return buildAppointment({
    id: appointment.id,
    patient: { id: view.patientId, name: patient.display ?? "" },
    doctor,
    slot,
    visitType: view.visitType,
    reason: view.reason,
    created: appointment.created,
  });
}

export function updateAppointmentDetails(appointment: Appointment, visitType: VisitType, reason: string): Appointment {
  const next: Appointment = { ...appointment };
  delete next.reasonCode;
  return { ...next, appointmentType: visitTypeConcept(visitType), ...(reason.trim() ? { reasonCode: [{ text: reason.trim() }] } : {}) };
}

export const cancelAppointment = (appointment: Appointment, reason: CancelReason): Appointment => ({
  ...appointment,
  status: "cancelled",
  cancelationReason: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/appointment-cancellation-reason", code: reason }] },
});

const actor = (appointment: Appointment, type: string) => appointment.participant.find((item) => item.actor.reference.startsWith(`${type}/`))?.actor;

export function toAppointmentView(appointment: Appointment) {
  const code = appointment.appointmentType?.coding?.[0]?.code;
  return {
    id: appointment.id,
    status: appointment.status,
    practitionerId: actor(appointment, "Practitioner")?.reference.split("/")[1] ?? "",
    start: appointment.start,
    minutes: appointment.minutesDuration ?? 0,
    patientId: actor(appointment, "Patient")?.reference.split("/")[1] ?? "",
    patient: actor(appointment, "Patient")?.display ?? "",
    patientMr: actor(appointment, "Patient")?.identifier?.value ?? "",
    doctor: actor(appointment, "Practitioner")?.display ?? "",
    location: actor(appointment, "Location")?.display ?? "",
    specialty: appointment.specialty?.[0]?.text ?? "",
    visitType: (VISIT_TYPES as readonly string[]).includes(code ?? "") ? (code as VisitType) : "ROUTINE",
    reason: appointment.reasonCode?.[0]?.text ?? "",
    /** The doctor who referred the patient (their name only), or empty. */
    referredBy: appointment.basedOn?.[0]?.display ?? "",
  };
}
