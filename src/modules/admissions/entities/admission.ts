import type { Encounter } from "./fhir";

/** What the admission screens work with: flat, ready to draw, made from the FHIR resources. */

export const WARD_KINDS = ["general", "semiPrivate", "private", "icu"] as const;
export type WardKind = (typeof WARD_KINDS)[number];

export const BED_STATES = ["free", "occupied", "cleaning", "closed"] as const;
export type BedState = (typeof BED_STATES)[number];

/** FHIR v3 ActPriority: how urgent the admission is. */
export const ADMISSION_TYPES = ["EL", "UR", "EM"] as const;
export type AdmissionType = (typeof ADMISSION_TYPES)[number];

/** FHIR `admit-source`: where the patient comes from. */
export const ADMIT_SOURCES = ["outp", "emd", "gp", "hosp-trans", "other"] as const;
export type AdmitSource = (typeof ADMIT_SOURCES)[number];

export const DIETS = ["", "regular", "soft", "liquid", "diabetic", "nil"] as const;
export type Diet = (typeof DIETS)[number];

export interface Occupant {
  /** Encounter id. */
  admissionId: string;
  patientId: string;
  patientName: string;
  doctor: string;
  /** FHIR instant. */
  since: string;
  type: AdmissionType;
  reason: string;
}

export interface Bed {
  id: string;
  name: string;
  state: BedState;
  occupant?: Occupant;
}

export interface Room {
  id: string;
  name: string;
  beds: Bed[];
}

export interface Ward {
  id: string;
  name: string;
  kind: WardKind;
  /** Building and floor, as one line. */
  place: string;
  /** Set for a ward that takes only men or only women. */
  gender?: "male" | "female";
  rooms: Room[];
}

export interface AttendingDoctor {
  id: string;
  name: string;
  specialty: string;
}

/** A bed together with where it is. */
export interface PlacedBed {
  ward: Ward;
  room: Room;
  bed: Bed;
}

export const placedBeds = (wards: Ward[]): PlacedBed[] => wards.flatMap((ward) => ward.rooms.flatMap((room) => room.beds.map((bed) => ({ ward, room, bed }))));

export function countBeds(beds: Bed[]): Record<BedState, number> {
  const count: Record<BedState, number> = { free: 0, occupied: 0, cleaning: 0, closed: 0 };
  for (const bed of beds) count[bed.state] += 1;
  return count;
}

const ACT_CODE = "http://terminology.hl7.org/CodeSystem/v3-ActCode";
const ACT_PRIORITY = "http://terminology.hl7.org/CodeSystem/v3-ActPriority";
const PARTICIPATION = "http://terminology.hl7.org/CodeSystem/v3-ParticipationType";
const ADMIT_SOURCE = "http://terminology.hl7.org/CodeSystem/admit-source";

export function buildAdmission({
  id,
  patient,
  doctor,
  place,
  type,
  source,
  diet,
  reason,
  start,
}: {
  id: string;
  patient: { id: string; name: string };
  doctor: AttendingDoctor;
  place: PlacedBed;
  type: AdmissionType;
  source: AdmitSource;
  diet: Diet;
  reason: string;
  start: string;
}): Encounter {
  return {
    resourceType: "Encounter",
    id,
    status: "in-progress",
    class: { system: ACT_CODE, code: "IMP", display: "inpatient encounter" },
    priority: { coding: [{ system: ACT_PRIORITY, code: type }] },
    subject: { reference: `Patient/${patient.id}`, display: patient.name },
    participant: [{ type: [{ coding: [{ system: PARTICIPATION, code: "ATND" }] }], individual: { reference: `Practitioner/${doctor.id}`, display: doctor.name } }],
    period: { start },
    ...(reason.trim() ? { reasonCode: [{ text: reason.trim() }] } : {}),
    hospitalization: {
      admitSource: { coding: [{ system: ADMIT_SOURCE, code: source }] },
      ...(diet ? { dietPreference: [{ text: diet }] } : {}),
    },
    location: [{ location: { reference: `Location/${place.bed.id}`, display: `${place.ward.name}, ${place.bed.name}` }, status: "active", period: { start } }],
  };
}

const toOccupant = (encounter: Encounter): Occupant => {
  const type = encounter.priority?.coding?.[0]?.code;
  return {
    admissionId: encounter.id,
    patientId: encounter.subject.reference.split("/")[1] ?? "",
    patientName: encounter.subject.display ?? "",
    doctor: encounter.participant[0]?.individual.display ?? "",
    since: encounter.period.start,
    type: (ADMISSION_TYPES as readonly string[]).includes(type ?? "") ? (type as AdmissionType) : "EL",
    reason: encounter.reasonCode?.[0]?.text ?? "",
  };
};

/** The wards with the beds taken by these admissions shown as occupied. */
export function withAdmissions(wards: Ward[], admissions: Encounter[]): Ward[] {
  const byBed = new Map(admissions.map((item) => [item.location[0]?.location.reference, item]));
  return wards.map((ward) => ({
    ...ward,
    rooms: ward.rooms.map((room) => ({
      ...room,
      beds: room.beds.map((bed): Bed => {
        const admission = byBed.get(`Location/${bed.id}`);
        return admission ? { ...bed, state: "occupied", occupant: toOccupant(admission) } : bed;
      }),
    })),
  }));
}
