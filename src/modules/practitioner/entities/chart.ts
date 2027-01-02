import { inDateRange, matchesList } from "@/modules/shared/entities/table/url-filters";
import { clinicClock } from "@/modules/shared/entities/datetime";
import type { Condition, MedicationRequest, Observation, QuestionnaireResponse, ServiceRequest } from "./fhir";

export type VisitStatus = "planned" | "arrived" | "in-progress" | "finished";
export const VISIT_STATUSES: VisitStatus[] = ["planned", "arrived", "in-progress", "finished"];

/** Everything recorded in one encounter, and where the encounter stands. */
export interface Chart {
  status: VisitStatus;
  note: QuestionnaireResponse | null;
  observations: Observation[];
  conditions: Condition[];
  serviceRequests: ServiceRequest[];
  medicationRequests: MedicationRequest[];
}

export const emptyChart = (status: VisitStatus): Chart => ({ status, note: null, observations: [], conditions: [], serviceRequests: [], medicationRequests: [] });

export interface ChartPatient {
  id: string;
  name: string;
  /** The patient's ID (medical record number); absent when there is none. */
  identifier?: string;
  gender: "male" | "female" | "other" | "unknown";
  /** Absent when the birth date is unknown. */
  age?: number;
  /** The patient's mobile (else first) phone number; absent when there is none. */
  phone?: string;
  /** Absent when allergies have not been read, which is not the same as none. */
  allergies?: string[];
}

/** One outpatient visit or one admission, as the doctor's lists and the chart screen see it. */
export interface Visit {
  /** Encounter id. */
  id: string;
  kind: "outpatient" | "inpatient";
  patient: ChartPatient;
  /** FHIR instant: the appointment time, or when the patient was admitted. */
  start: string;
  reason: string;
  visitType?: "ROUTINE" | "FOLLOWUP" | "CHECKUP";
  ward?: string;
  bed?: string;
  chart: Chart;
}

/** The calendar day (YYYY-MM-DD) of an instant at the clinic. */
export const clinicDay = (instant: string | number) => clinicClock.day(instant);

export const PERIODS = ["today", "upcoming", "past"] as const;
export type Period = (typeof PERIODS)[number];
export const periodOf = (start: string, today: string): Period => {
  const day = clinicDay(start);
  return day === today ? "today" : day > today ? "upcoming" : "past";
};

/** The filters of the doctor's appointments list, read from the address by the server: the period, the statuses and the time range. */
export interface VisitFilters {
  period: Period;
  status: string[];
  /** The "from~to" range of the appointment time. */
  start: string;
}

/**
 * The appointments of the chosen period that match the other filters, in the order the doctor works: the ones still waiting
 * (planned, arrived, in progress) first, finished ones after, each group by time with whoever came first at the top. The past
 * reads newest first.
 */
export function filterAppointments(visits: Visit[], today: string, filters: VisitFilters): Visit[] {
  const done = (visit: Visit) => (visit.chart.status === "finished" ? 1 : 0);
  return visits
    .filter((visit) => periodOf(visit.start, today) === filters.period && matchesList(visit.chart.status, filters.status) && inDateRange(visit.start, filters.start))
    .sort((a, b) => (filters.period === "past" ? b.start.localeCompare(a.start) : done(a) - done(b) || a.start.localeCompare(b.start)));
}

/** How many appointments fall in each period (before the other filters), for the period buttons. */
export const countByPeriod = (visits: Visit[], today: string): Record<Period, number> => ({
  today: visits.filter((visit) => periodOf(visit.start, today) === "today").length,
  upcoming: visits.filter((visit) => periodOf(visit.start, today) === "upcoming").length,
  past: visits.filter((visit) => periodOf(visit.start, today) === "past").length,
});

export const NOTE_PARTS = ["subjective", "objective", "assessment", "plan"] as const;
export type NotePart = (typeof NOTE_PARTS)[number];
export type NoteDraft = Record<NotePart, string>;

export const noteToDraft = (note: QuestionnaireResponse | null): NoteDraft => {
  const read = (part: NotePart) => note?.item.find((item) => item.linkId === part)?.answer[0]?.valueString ?? "";
  return { subjective: read("subjective"), objective: read("objective"), assessment: read("assessment"), plan: read("plan") };
};

/** Who and when, for every resource recorded in an encounter. */
export interface Stamp {
  id: string;
  at: string;
  patient: ChartPatient;
  encounterId: string;
  doctor: string;
}

const about = (stamp: Stamp) => ({
  id: stamp.id,
  subject: { reference: `Patient/${stamp.patient.id}`, display: stamp.patient.name },
  encounter: { reference: `Encounter/${stamp.encounterId}` },
});
const requester = (stamp: Stamp) => ({ reference: "Practitioner/demo-pract-1", display: stamp.doctor });

export const buildNote = (stamp: Stamp, draft: NoteDraft, status: "in-progress" | "completed"): QuestionnaireResponse => ({
  resourceType: "QuestionnaireResponse",
  ...about(stamp),
  status,
  authored: stamp.at,
  author: requester(stamp),
  item: NOTE_PARTS.filter((part) => draft[part].trim()).map((part) => ({ linkId: part, answer: [{ valueString: draft[part].trim() }] })),
});

/** The vital signs offered, with their LOINC and UCUM codes. Blood pressure is one observation with two parts. */
export const VITALS = [
  { key: "systolic", loinc: "8480-6", unit: "mmHg", code: "mm[Hg]", min: 40, max: 300 },
  { key: "diastolic", loinc: "8462-4", unit: "mmHg", code: "mm[Hg]", min: 20, max: 200 },
  { key: "pulse", loinc: "8867-4", unit: "/min", code: "/min", min: 20, max: 300 },
  { key: "temperature", loinc: "8310-5", unit: "°F", code: "[degF]", min: 85, max: 115 },
  { key: "spo2", loinc: "59408-5", unit: "%", code: "%", min: 30, max: 100 },
  { key: "respiration", loinc: "9279-1", unit: "/min", code: "/min", min: 4, max: 80 },
  { key: "weight", loinc: "29463-7", unit: "kg", code: "kg", min: 1, max: 400 },
  { key: "height", loinc: "8302-2", unit: "cm", code: "cm", min: 30, max: 250 },
] as const;
export type VitalKey = (typeof VITALS)[number]["key"];
export type VitalValues = Partial<Record<VitalKey, number>>;

const LOINC = "http://loinc.org";
const quantity = (key: VitalKey, value: number) => {
  const vital = VITALS.find((item) => item.key === key)!;
  return { value, unit: vital.unit, system: "http://unitsofmeasure.org" as const, code: vital.code };
};
const loinc = (key: VitalKey) => ({ coding: [{ system: LOINC, code: VITALS.find((item) => item.key === key)!.loinc }], text: key });

export function buildVitals(stamp: Stamp, values: VitalValues): Observation[] {
  const base = (suffix: string) => observed(stamp, suffix, "vital-signs");
  const result: Observation[] = [];
  const { systolic, diastolic } = values;
  if (systolic !== undefined && diastolic !== undefined) {
    result.push({
      ...base("bp"),
      code: { coding: [{ system: LOINC, code: "85354-9" }], text: "bloodPressure" },
      component: [
        { code: loinc("systolic"), valueQuantity: quantity("systolic", systolic) },
        { code: loinc("diastolic"), valueQuantity: quantity("diastolic", diastolic) },
      ],
    });
  }
  for (const { key } of VITALS) {
    const value = values[key];
    if (key === "systolic" || key === "diastolic" || value === undefined) continue;
    result.push({ ...base(key), code: loinc(key), valueQuantity: quantity(key, value) });
  }
  return result;
}

export type ObservationKind = "vital-signs" | "exam" | "social-history";
export const kindOf = (observation: Observation) => observation.category[0]?.coding?.[0]?.code as ObservationKind;

const observed = (stamp: Stamp, suffix: string, kind: ObservationKind) => ({
  resourceType: "Observation" as const,
  ...about(stamp),
  id: `${stamp.id}-${suffix}`,
  status: "final" as const,
  category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: kind }] }],
  effectiveDateTime: stamp.at,
});
const withNote = (note: string) => (note.trim() ? { note: [{ text: note.trim() }] } : {});

export const PRESENCE = ["present", "absent"] as const;
export type Presence = (typeof PRESENCE)[number];
export interface Finding {
  name: string;
  presence: Presence;
  note: string;
}

export const buildFindings = (stamp: Stamp, findings: Finding[]): Observation[] =>
  findings.map((finding, index) => ({
    ...observed(stamp, `exam-${index}`, "exam"),
    code: { text: finding.name },
    valueCodeableConcept: { text: finding.presence },
    ...withNote(finding.note),
  }));

/** The habits a liver clinic asks about, with their LOINC codes and the answers offered. */
export const HABITS = [
  { key: "alcohol", loinc: "11331-6", answers: ["never", "former", "occasional", "regular"] },
  { key: "smoking", loinc: "72166-2", answers: ["never", "former", "occasional", "regular"] },
] as const;
export type HabitKey = (typeof HABITS)[number]["key"];
export type HabitAnswer = (typeof HABITS)[number]["answers"][number];
export type HabitValues = Partial<Record<HabitKey, { answer: HabitAnswer; note: string }>>;

export const buildHabits = (stamp: Stamp, values: HabitValues): Observation[] =>
  HABITS.flatMap(({ key, loinc: code }) => {
    const value = values[key];
    if (!value) return [];
    return [{ ...observed(stamp, key, "social-history"), code: { coding: [{ system: LOINC, code }], text: key }, valueCodeableConcept: { text: value.answer }, ...withNote(value.note) }];
  });

const verification = (code: string) => ({ coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-ver-status", code }] });

export const buildCondition = (stamp: Stamp, item: { name: string; code?: string }, certainty: "provisional" | "confirmed"): Condition => ({
  resourceType: "Condition",
  ...about(stamp),
  clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }] },
  verificationStatus: verification(certainty),
  code: { ...(item.code ? { coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: item.code }] } : {}), text: item.name },
  recordedDate: stamp.at,
});

/** A diagnosis recorded by mistake stays on record, marked as such (FHIR allows no clinical status with it). */
export const conditionInError = (condition: Condition): Condition => {
  const next: Condition = { ...condition, verificationStatus: verification("entered-in-error") };
  delete next.clinicalStatus;
  return next;
};
export const certaintyOf = (condition: Condition) => condition.verificationStatus.coding?.[0]?.code as "provisional" | "confirmed" | "entered-in-error";

export const SERVICE_CATEGORIES = ["laboratory", "imaging", "procedure"] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];
export const PRIORITIES = ["routine", "urgent", "stat"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const buildServiceRequest = (stamp: Stamp, item: { name: string; category: ServiceCategory }, priority: Priority, note: string): ServiceRequest => ({
  resourceType: "ServiceRequest",
  ...about(stamp),
  status: "active",
  intent: "order",
  priority,
  category: [{ text: item.category }],
  code: { text: item.name },
  authoredOn: stamp.at,
  requester: requester(stamp),
  ...(note.trim() ? { note: [{ text: note.trim() }] } : {}),
});

export const FREQUENCIES = ["OD", "BD", "TDS", "QID", "HS", "SOS", "STAT"] as const;
export type Frequency = (typeof FREQUENCIES)[number];
export const ROUTES = ["oral", "iv", "im", "sc"] as const;
export type Route = (typeof ROUTES)[number];
export const FOOD = ["", "before", "after"] as const;
export type Food = (typeof FOOD)[number];

export interface Prescription {
  name: string;
  dose: string;
  frequency: Frequency;
  route: Route;
  food: Food;
  days: number | null;
}

export const buildMedicationRequest = (stamp: Stamp, kind: Visit["kind"], rx: Prescription): MedicationRequest => ({
  resourceType: "MedicationRequest",
  ...about(stamp),
  status: "active",
  intent: "order",
  category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/medicationrequest-category", code: kind }] }],
  medicationCodeableConcept: { text: rx.name },
  authoredOn: stamp.at,
  requester: requester(stamp),
  dosageInstruction: [
    {
      text: rx.dose.trim(),
      route: { text: rx.route },
      timing: { code: { text: rx.frequency } },
      ...(rx.food ? { additionalInstruction: [{ text: rx.food }] } : {}),
    },
  ],
  ...(rx.days ? { dispenseRequest: { expectedSupplyDuration: { value: rx.days, unit: "days", system: "http://unitsofmeasure.org" as const, code: "d" } } } : {}),
});
