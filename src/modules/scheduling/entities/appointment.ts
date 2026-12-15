import { z } from "zod";
import { compact } from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";
import { VISIT_TYPES, clinicInstant, visitTypeConcept, type VisitType } from "./booking/directory";
import type { CodeableConcept } from "./booking/fhir";
import { ReferralSchema } from "./referral";

/**
 * A doctor to book with: one PractitionerRole, with the practitioner, the healthcare service and the place it points
 * to already read. Everything an appointment needs about the doctor comes from here, so the front desk types none of
 * it. Built on the server from the gateway's answer.
 */
export interface DoctorOption {
  /** PractitionerRole id: the doctor in one role at one place. */
  id: string;
  practitionerId: string;
  name: string;
  qualification: string;
  languages: string[];
  specialty?: CodeableConcept;
  specialtyName: string;
  /** Names of the healthcare service the role works in, if it has one. */
  serviceId?: string;
  serviceName: string;
  serviceCategory: CodeableConcept[];
  serviceType: CodeableConcept[];
  /** The category's text, for display. */
  category: string;
  locationId?: string;
  location: string;
}

/** The appointment list: sorted by date and time (oldest first by default), filtered by status and type, all on the FHIR server. */
export const appointmentsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["start"],
  filterableColumns: ["status", "visitType"],
  defaultSort: [{ id: "start", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;
export type AppointmentSortField = "start";

/**
 * The three views of the list, which never overlap. Today: the queue, booked and arrived for today. Done: today's
 * completed and cancelled. Past: before today, every status, optionally narrowed to a range of days (`from`, `to`:
 * clinic dates, both included).
 */
export const APPOINTMENT_TABS = ["today", "done", "past"] as const;
export type AppointmentTab = (typeof APPOINTMENT_TABS)[number];
export interface AppointmentScope {
  tab: AppointmentTab;
  /** Clinic dates ("2026-12-10"), only used by the past tab. */
  from?: string;
  to?: string;
}
export type AppointmentCounts = Record<AppointmentTab, number>;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const validDay = (value: string | undefined) => (value && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? value : undefined);
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** The tab and day range from the page's search params (untrusted: anything unknown falls back to today). */
export function parseScope(params: Record<string, string | string[] | undefined>): AppointmentScope {
  const tab = (APPOINTMENT_TABS as readonly string[]).includes(first(params.tab) ?? "") ? (first(params.tab) as AppointmentTab) : "today";
  if (tab !== "past") return { tab };
  const from = validDay(first(params.from));
  const to = validDay(first(params.to));
  return { tab, ...(from ? { from } : {}), ...(to ? { to } : {}) };
}

const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** The start of a clinic day as a UTC instant (no "+" in it, which a query string would turn into a space). */
const dayStart = (day: string) => new Date(clinicInstant(day, "00:00")).toISOString();

/** The statuses each tab can hold (past holds all of them). */
export const TAB_STATUSES: Record<AppointmentTab, readonly string[]> = {
  today: ["booked", "arrived"],
  done: ["fulfilled", "cancelled"],
  past: ["booked", "arrived", "fulfilled", "cancelled"],
};

/** What a tab means for the FHIR search: the `date` conditions (all must hold) and the statuses it holds. `today` is the clinic's date now. */
export function scopeSearch(scope: AppointmentScope, today: string): { dates: string[]; statuses: readonly string[] } {
  const statuses = TAB_STATUSES[scope.tab];
  if (scope.tab !== "past") return { dates: [`ge${dayStart(today)}`, `lt${dayStart(nextDay(today))}`], statuses };
  return {
    statuses,
    dates: [`lt${dayStart(today)}`, ...(scope.from ? [`ge${dayStart(scope.from)}`] : []), ...(scope.to ? [`lt${dayStart(nextDay(scope.to))}`] : [])],
  };
}

/** The FHIR statuses the list can filter by. */
export const APPOINTMENT_STATUSES = ["booked", "arrived", "fulfilled", "cancelled"] as const;

/** FHIR ids are letters, digits, "-" and "." (at most 64): anything else never reaches a search or a reference. */
const fhirId = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);

export const WALK_IN_STATUSES = ["arrived", "booked"] as const;
export type WalkInStatus = (typeof WALK_IN_STATUSES)[number];

/** The walk-in booking: patient, doctor (a PractitionerRole id), status, type, an optional reason and, when another doctor sent the patient, the referral. */
export const WalkInBookingSchema = z.object({
  patientId: fhirId,
  doctorId: fhirId,
  status: z.enum(WALK_IN_STATUSES),
  visitType: z.enum(VISIT_TYPES),
  reason: z.string().trim().max(300),
  referral: ReferralSchema.optional(),
});
export type TWalkInBooking = z.infer<typeof WalkInBookingSchema>;

/** The small changes the front desk can make to an appointment: arrived, completed, edited or cancelled. */
export const AppointmentChangeSchema = z.discriminatedUnion("change", [
  z.object({ change: z.literal("arrive"), id: fhirId }),
  z.object({ change: z.literal("complete"), id: fhirId }),
  z.object({ change: z.literal("edit"), id: fhirId, visitType: z.enum(VISIT_TYPES), reason: z.string().trim().max(300) }),
  z.object({ change: z.literal("cancel"), id: fhirId }),
]);
export type TAppointmentChange = z.infer<typeof AppointmentChangeSchema>;

const reference = (type: string, id: string, display: string) => ({ actor: { reference: `${type}/${id}`, display }, required: "required", status: "accepted" });

/**
 * The FHIR Appointment of a walk-in: no slot and no schedule, the patient is at the desk, so it starts now. R4 only
 * allows an appointment without start and end when it is proposed, cancelled or waitlisted, so the end is the same
 * moment until the visit is completed. Service, category and specialty are the doctor's own (from the role and its
 * healthcare service). Empty parts are left out, because the FHIR server refuses empty values.
 */
export function walkInResource(input: { doctor: DoctorOption; patientId: string; status: WalkInStatus; visitType: VisitType; reason: string; now: Date; referralId?: string }): Record<string, unknown> {
  const { doctor, now } = input;
  const moment = now.toISOString();
  return compact({
    status: input.status,
    serviceCategory: doctor.serviceCategory,
    serviceType: doctor.serviceType,
    specialty: doctor.specialty ? [doctor.specialty] : [],
    appointmentType: visitTypeConcept(input.visitType),
    reasonCode: input.reason ? [{ text: input.reason }] : [],
    // The referral this visit is for (a ServiceRequest), when another doctor sent the patient.
    basedOn: input.referralId ? [{ reference: `ServiceRequest/${input.referralId}` }] : [],
    start: moment,
    end: moment,
    created: moment,
    participant: [
      { actor: { reference: `Patient/${input.patientId}` }, required: "required", status: "accepted" },
      reference("Practitioner", doctor.practitionerId, doctor.name),
      ...(doctor.locationId ? [reference("Location", doctor.locationId, doctor.location)] : []),
      ...(doctor.serviceId ? [reference("HealthcareService", doctor.serviceId, doctor.serviceName)] : []),
    ],
  }) as Record<string, unknown>;
}

/** The merge-patch for one change: only the elements that change (`null` removes one). */
export function changePatch(change: TAppointmentChange, now: Date): Record<string, unknown> {
  switch (change.change) {
    case "arrive":
      return { status: "arrived" };
    case "complete":
      // The visit is over: now the end is real.
      return { status: "fulfilled", end: now.toISOString() };
    case "edit":
      return { appointmentType: visitTypeConcept(change.visitType), reasonCode: change.reason ? [{ text: change.reason }] : null };
    case "cancel":
      return { status: "cancelled" };
  }
}
