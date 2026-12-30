import { z } from "zod";
import { FHIR_ID } from "./fhir/fhir-id";

/**
 * An inpatient stay as the doctor asks for it and the inpatient coordinator manages it. In FHIR it is one Encounter
 * (class IMP) whose `partOf` is the outpatient Encounter of the visit: `planned` when requested, `in-progress` when the
 * patient is in the bed, `finished` at discharge, `cancelled` when it will not happen. Shared by the doctor's consultation
 * screen and the inpatient module (modules never import each other).
 */

export const ADMISSION_STATUSES = ["planned", "in-progress", "finished", "cancelled"] as const;
export type AdmissionStatus = (typeof ADMISSION_STATUSES)[number];

/** Who is asking for it, and when the patient comes: `planned` (will come later) or `now` (already here, admitted at once). */
export const ADMISSION_MODES = ["planned", "now"] as const;
export type AdmissionMode = (typeof ADMISSION_MODES)[number];

/** The places a patient can be put: a ward, a room or a bed (FHIR `location-physical-type`). */
export const STAY_KINDS = ["wa", "ro", "bd"] as const;
export type StayKind = (typeof STAY_KINDS)[number];

/** A bed is free, has a patient in it, or cannot be used now (cleaning, closed, isolation...). Wards and rooms are always free. */
export type Occupancy = "free" | "occupied" | "unavailable";

/** v2-0116 bed status codes: what each one means for choosing a bed. */
export const BED_STATUS_CODES = { free: "U", occupied: "O", housekeeping: "H", closed: "C", isolated: "I", contaminated: "K" } as const;
export type BedStatusCode = (typeof BED_STATUS_CODES)[keyof typeof BED_STATUS_CODES];

/** The bed statuses the coordinator may set by hand (occupied is set by admitting a patient). */
export const SETTABLE_BED_STATUSES = ["U", "H", "C", "I"] as const;

export function occupancyOf(code: string): Occupancy {
  if (code === "" || code === "U") return "free";
  return code === "O" ? "occupied" : "unavailable";
}

/** A ward, room or bed that can be chosen. */
export interface StayPlace {
  id: string;
  name: string;
  kind: StayKind;
  /** The place it is inside (a bed's room, a room's ward), by name; empty for none. */
  parent: string;
  /** Everything it is inside, from the top (below the clinic's site) down to its parent: block, floor, ward, room. */
  path: { id: string; name: string }[];
  /** v2-0116 code of the bed's status; empty for a ward or room, or when never set. */
  statusCode: string;
  occupancy: Occupancy;
}

/** One inpatient Encounter, read for a list. */
export interface Admission {
  id: string;
  status: string;
  patient: { id: string; name: string; identifier: string; gender: string; age: string };
  /** The ward, room or bed it is in (or planned for), or null when none is recorded. */
  place: { id: string; name: string } | null;
  /** Planned start while planned, the real start once in progress. ISO, or "". */
  start: string;
  end: string;
  /** When it was asked for (the first entry of the Encounter's status history). */
  requestedAt: string;
  reason: string;
  /** The doctor who asked for it, as written on the Encounter. */
  requestedBy: string;
  /** That doctor's Practitioner id (the stay's participant), "" when none is recorded. */
  practitionerId: string;
  /** The visit's outpatient Encounter, when there is one. */
  outpatientEncounterId: string;
  /** The Encounter's class code: IMP for every inpatient stay. */
  classCode: string;
  /** When each status began and ended, oldest first (the Encounter's status history). */
  history: { status: string; start: string; end: string }[];
}

/** A clinic-local or offset date-time typed in a form, or empty. */
const when = z
  .string()
  .trim()
  .refine((value) => value === "" || !Number.isNaN(Date.parse(value)), { message: "validation.invalidFormat" });

const placeId = z.string().trim().min(1, "validation.required").regex(FHIR_ID, "validation.invalidFormat");

/** The end must not be before the start (when both are given). */
const periodInOrder = (value: { plannedStart: string; plannedEnd: string }, context: z.RefinementCtx) => {
  if (value.plannedStart && value.plannedEnd && Date.parse(value.plannedEnd) < Date.parse(value.plannedStart)) {
    context.addIssue({ code: "custom", path: ["plannedEnd"], message: "validation.periodOrder" });
  }
};

/**
 * What the admission dialog sends, from the doctor's consultation screen and from the coordinator's patient page alike.
 * The doctor's request carries the visit's `appointmentId` and is always `planned` (the server enforces it): the coordinator
 * admits when the patient arrives. The coordinator's own admission has no appointment and may be `planned` or `now`.
 */
export const AdmissionSchema = z
  .object({
    patientId: z.string().trim().regex(FHIR_ID),
    /** The visit this follows from; empty when the coordinator admits a patient directly. */
    appointmentId: z.string().trim().regex(FHIR_ID).or(z.literal("")),
    mode: z.enum(ADMISSION_MODES),
    placeId,
    plannedStart: when,
    plannedEnd: when,
    reason: z.string().trim().max(500),
  })
  .superRefine(periodInOrder);
export type AdmissionInput = z.infer<typeof AdmissionSchema>;

/** Admit a planned encounter: the patient has come. `placeId` changes the place (empty keeps the planned one). */
export const StartAdmissionSchema = z.object({
  encounterId: z.string().trim().regex(FHIR_ID),
  placeId: z.string().trim().regex(FHIR_ID).or(z.literal("")),
});
export type StartAdmissionInput = z.infer<typeof StartAdmissionSchema>;

/** Cancel a planned encounter, or discharge one that is in progress. */
export const AdmissionIdSchema = z.object({ encounterId: z.string().trim().regex(FHIR_ID) });

/** Move a patient who is in the hospital to another place: the new place must be free; the old one is freed. */
export const TransferAdmissionSchema = z.object({
  encounterId: z.string().trim().regex(FHIR_ID),
  placeId,
});
export type TransferAdmissionInput = z.infer<typeof TransferAdmissionSchema>;

export const SetBedStatusSchema = z.object({
  placeId: z.string().trim().regex(FHIR_ID),
  status: z.enum(SETTABLE_BED_STATUSES),
});
export type SetBedStatusInput = z.infer<typeof SetBedStatusSchema>;
