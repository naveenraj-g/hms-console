import { z } from "zod";
import { compact } from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";
import { CANCEL_REASONS, VISIT_TYPES, visitTypeConcept, type VisitType } from "./booking/directory";
import type { CodeableConcept } from "./booking/fhir";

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

/** The FHIR statuses the list can filter by. */
export const APPOINTMENT_STATUSES = ["booked", "arrived", "fulfilled", "cancelled"] as const;

/** FHIR ids are letters, digits, "-" and "." (at most 64): anything else never reaches a search or a reference. */
const fhirId = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);

export const WALK_IN_STATUSES = ["arrived", "booked"] as const;
export type WalkInStatus = (typeof WALK_IN_STATUSES)[number];

/** The walk-in booking: patient, doctor (a PractitionerRole id), status, type and an optional reason. */
export const WalkInBookingSchema = z.object({
  patientId: fhirId,
  doctorId: fhirId,
  status: z.enum(WALK_IN_STATUSES),
  visitType: z.enum(VISIT_TYPES),
  reason: z.string().trim().max(300),
});
export type TWalkInBooking = z.infer<typeof WalkInBookingSchema>;

/** The small changes the front desk can make to an appointment: arrived, completed, edited or cancelled. */
export const AppointmentChangeSchema = z.discriminatedUnion("change", [
  z.object({ change: z.literal("arrive"), id: fhirId }),
  z.object({ change: z.literal("complete"), id: fhirId }),
  z.object({ change: z.literal("edit"), id: fhirId, visitType: z.enum(VISIT_TYPES), reason: z.string().trim().max(300) }),
  z.object({ change: z.literal("cancel"), id: fhirId, reason: z.enum(CANCEL_REASONS) }),
]);
export type TAppointmentChange = z.infer<typeof AppointmentChangeSchema>;

const reference = (type: string, id: string, display: string) => ({ actor: { reference: `${type}/${id}`, display }, required: "required", status: "accepted" });

/**
 * The FHIR Appointment of a walk-in: no slot and no schedule, the patient is at the desk, so it starts now. R4 only
 * allows an appointment without start and end when it is proposed, cancelled or waitlisted, so the end is the same
 * moment until the visit is completed. Service, category and specialty are the doctor's own (from the role and its
 * healthcare service). Empty parts are left out, because the FHIR server refuses empty values.
 */
export function walkInResource(input: { doctor: DoctorOption; patientId: string; status: WalkInStatus; visitType: VisitType; reason: string; now: Date }): Record<string, unknown> {
  const { doctor, now } = input;
  const moment = now.toISOString();
  return compact({
    status: input.status,
    serviceCategory: doctor.serviceCategory,
    serviceType: doctor.serviceType,
    specialty: doctor.specialty ? [doctor.specialty] : [],
    appointmentType: visitTypeConcept(input.visitType),
    reasonCode: input.reason ? [{ text: input.reason }] : [],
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
      return { status: "cancelled", cancelationReason: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/appointment-cancellation-reason", code: change.reason }] } };
  }
}
