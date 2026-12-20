import { VITAL_CHOICES, VITAL_COMMENT, VITAL_FIELDS, emptyVitals, type ReadingPerson, type VitalValues, type VitalsReading } from "@/modules/shared/entities/vitals";

/**
 * Vital signs as FHIR R4 Observations (category `vital-signs`). Pure functions, no I/O.
 *
 * One Observation per measurement; blood pressure is one Observation with a systolic and a diastolic component.
 * A READING is one set of measurements taken together: its Observations share an identifier
 * `urn:hms:vital-sign|<appointment>:<reading>:<measurement>`. Plain text for now (`code.text`, a unit without a code
 * system); when LOINC and UCUM are loaded, the `coding` is added here and nowhere else.
 */

export const IDENTIFIER_SYSTEM = "urn:hms:vital-sign";
export const CATEGORY = "vital-signs";
const CATEGORY_SYSTEM = "http://terminology.hl7.org/CodeSystem/observation-category";

type Measure = { display: string; unit: string };

/** The single-value measurements, by the name the identifier carries (the `server` name of the field). */
const SINGLE: Record<string, Measure> = {
  temperature: { display: "Body temperature", unit: "°F" },
  pulse: { display: "Heart rate", unit: "/min" },
  respiratory_rate: { display: "Respiratory rate", unit: "/min" },
  spo2: { display: "Oxygen saturation", unit: "%" },
  weight: { display: "Body weight", unit: "kg" },
  height: { display: "Body height", unit: "cm" },
  blood_sugar_fasting: { display: "Fasting blood glucose", unit: "mg/dL" },
  blood_sugar_random: { display: "Random blood glucose", unit: "mg/dL" },
  pain_score: { display: "Pain severity score", unit: "/10" },
  hip_to_waist: { display: "Hip to waist ratio", unit: "" },
  neck_circumference: { display: "Neck circumference", unit: "cm" },
};
/** The measurements picked from a list, and the free comment, by the name the identifier carries. */
const CHOICES = Object.fromEntries(VITAL_CHOICES.map((choice) => [choice.server, choice])) as Record<string, (typeof VITAL_CHOICES)[number]>;
const COMMENT = VITAL_COMMENT.server;
const SYSTOLIC: Measure = { display: "Systolic blood pressure", unit: "mm[Hg]" };
const DIASTOLIC: Measure = { display: "Diastolic blood pressure", unit: "mm[Hg]" };
export const BLOOD_PRESSURE = "blood_pressure";

/** What the gateway returns for an Observation (see `observationSelection`). */
export interface ObservationNode {
  id: string;
  status: string;
  identifier?: { system?: string | null; value?: string | null }[] | null;
  effectiveDateTime?: string | null;
  performer?: { reference?: string | null; display?: string | null }[] | null;
  valueQuantity?: { value?: number | string | null } | null;
  valueString?: string | null;
  valueCodeableConcept?: { text?: string | null } | null;
  component?: { code?: { text?: string | null } | null; valueQuantity?: { value?: number | string | null } | null }[] | null;
}

/**
 * The values of one reading, by measurement name: numbers (`temperature`, `pulse`, ..., `systolic`, `diastolic`), the
 * chosen option's value (`capillary_refill`) or the comment text.
 */
export type Numbers = Record<string, number | string>;

/** The keys of the Observations a set of numbers needs: `{ key: { name: number } }` (blood pressure takes both values). */
export function wanted(numbers: Numbers): Record<string, Numbers> {
  const groups: Record<string, Numbers> = {};
  for (const name of [...Object.keys(SINGLE), ...Object.keys(CHOICES), COMMENT]) if (name in numbers) groups[name] = { [name]: numbers[name] };
  if ("systolic" in numbers && "diastolic" in numbers) groups[BLOOD_PRESSURE] = { systolic: numbers.systolic, diastolic: numbers.diastolic };
  return groups;
}

/** The values of a reading's form fields (empty fields are left out). */
export function numbersOf(values: VitalValues): Numbers {
  const numbers: Numbers = {};
  for (const field of VITAL_FIELDS) {
    const text = values[field.name].trim();
    if (text !== "") numbers[field.server] = Number(text);
  }
  for (const choice of VITAL_CHOICES) if (values[choice.name].trim() !== "") numbers[choice.server] = values[choice.name].trim();
  if (values.comment.trim() !== "") numbers[COMMENT] = values.comment.trim();
  return numbers;
}

/** The part of an Observation that holds the measurement (also what an edit sends). */
export function valueBody(key: string, group: Numbers): Record<string, unknown> {
  if (key === BLOOD_PRESSURE) {
    return {
      component: [
        { code: { text: SYSTOLIC.display }, valueQuantity: { value: group.systolic, unit: SYSTOLIC.unit } },
        { code: { text: DIASTOLIC.display }, valueQuantity: { value: group.diastolic, unit: DIASTOLIC.unit } },
      ],
    };
  }
  if (key === COMMENT) return { valueString: String(group[key]) };
  const choice = CHOICES[key];
  if (choice) {
    const option = choice.options.find((item) => item.value === group[key]);
    // Text only: a coding with a system the FHIR server does not know is checked against an outside terminology server, which is slow.
    return { valueCodeableConcept: { text: option?.text ?? String(group[key]) } };
  }
  const { unit } = SINGLE[key];
  return { valueQuantity: { value: group[key], ...(unit ? { unit } : {}) } };
}

export interface NewObservation {
  key: string;
  group: Numbers;
  readingId: string;
  appointmentId: string;
  patientId: string;
  encounterId: string;
  /** When the reading was taken (an ISO instant). */
  takenAt: string;
  /** Who took it: a FHIR reference such as "PractitionerRole/12" or "Practitioner/3" and the person's name, saved with it as `display`. */
  performer: { reference: string; display?: string } | null;
}

const CHOICE_NAMES: Record<string, string> = { capillary_refill: "Capillary refill time", oxygen_support: "Oxygen supplementation", [COMMENT]: "Comment" };
const measurementName = (key: string): string => (key === BLOOD_PRESSURE ? "Blood pressure" : (SINGLE[key]?.display ?? CHOICE_NAMES[key] ?? key));

export function newObservation(input: NewObservation): Record<string, unknown> {
  return {
    resourceType: "Observation",
    identifier: [{ system: IDENTIFIER_SYSTEM, value: `${input.appointmentId}:${input.readingId}:${input.key}` }],
    status: "final",
    category: [{ coding: [{ system: CATEGORY_SYSTEM, code: CATEGORY, display: "Vital Signs" }] }],
    code: { text: measurementName(input.key) },
    subject: { reference: `Patient/${input.patientId}` },
    encounter: { reference: `Encounter/${input.encounterId}` },
    effectiveDateTime: input.takenAt,
    ...(input.performer ? { performer: [{ reference: input.performer.reference, ...(input.performer.display ? { display: input.performer.display } : {}) }] } : {}),
    ...valueBody(input.key, input.group),
  };
}

function identifierParts(observation: ObservationNode): string[] {
  const found = observation.identifier?.find((identifier) => identifier.system === IDENTIFIER_SYSTEM);
  return found?.value ? found.value.split(":") : [];
}

/** Which measurement an Observation is, from its identifier (`<appointment>:<reading>:<key>`); null when it is not one of ours. */
export function keyOf(observation: ObservationNode): string | null {
  const key = identifierParts(observation).at(-1) ?? "";
  return key in SINGLE || key in CHOICES || key === COMMENT || key === BLOOD_PRESSURE ? key : null;
}

/** Which reading an Observation belongs to. An older identifier without a reading id (`<appointment>:<key>`) counts as reading "1". */
export function readingOf(observation: ObservationNode): string {
  const parts = identifierParts(observation);
  return parts.length >= 3 ? parts[parts.length - 2] : "1";
}

const numberOf = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** The numbers an Observation holds, by measurement name. */
export function readNumbers(observation: ObservationNode): Numbers {
  const key = keyOf(observation);
  if (key === BLOOD_PRESSURE) {
    const found: Numbers = {};
    for (const component of observation.component ?? []) {
      const value = numberOf(component.valueQuantity?.value);
      if (value === null) continue;
      if (component.code?.text === SYSTOLIC.display) found.systolic = value;
      else if (component.code?.text === DIASTOLIC.display) found.diastolic = value;
    }
    return found;
  }
  if (key === COMMENT) return observation.valueString ? { [key]: observation.valueString } : {};
  if (key && key in CHOICES) {
    const text = observation.valueCodeableConcept?.text;
    const option = CHOICES[key].options.find((item) => item.text === text);
    return option ? { [key]: option.value } : {};
  }
  const value = numberOf(observation.valueQuantity?.value);
  return key && value !== null ? { [key]: value } : {};
}

/** The Observation as FHIR JSON: what the gateway returned without the empty elements, and quantities as numbers. */
export function observationJson(observation: ObservationNode): Record<string, unknown> {
  const clean = (value: unknown, key?: string): unknown => {
    if (Array.isArray(value)) return value.map((item) => clean(item));
    if (value && typeof value === "object") {
      const entries = Object.entries(value).filter(([, item]) => item !== null && item !== undefined).map(([name, item]) => [name, clean(item, name)] as const);
      return Object.fromEntries(entries);
    }
    return key === "value" && typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : value;
  };
  return { resourceType: "Observation", ...(clean(observation) as Record<string, unknown>) };
}

/** True when the Observation is one of the visit's vitals and still stands (not marked as a mistake). */
export const isVital = (observation: ObservationNode): boolean => observation.status !== "entered-in-error" && keyOf(observation) !== null;

/** The readings the Observations make up, newest first. Who took one is its Observation's performer: the name saved with it (`display`) and the reference. */
export function readingsOf(observations: ObservationNode[]): VitalsReading[] {
  const grouped = new Map<string, ObservationNode[]>();
  for (const observation of observations) grouped.set(readingOf(observation), [...(grouped.get(readingOf(observation)) ?? []), observation]);
  const readings: VitalsReading[] = [];
  for (const [id, group] of grouped) {
    const values = emptyVitals();
    for (const observation of group) {
      const numbers = readNumbers(observation);
      for (const field of VITAL_FIELDS) if (field.server in numbers) values[field.name] = String(numbers[field.server]);
      for (const choice of VITAL_CHOICES) if (choice.server in numbers) values[choice.name] = String(numbers[choice.server]);
      if (COMMENT in numbers) values.comment = String(numbers[COMMENT]);
    }
    const times = group.map((observation) => observation.effectiveDateTime ?? "").sort();
    const performer = group.flatMap((observation) => observation.performer ?? []).find((item) => item.reference);
    const takenBy: ReadingPerson | null = performer?.reference ? { name: performer.display ?? "", references: [performer.reference] } : null;
    readings.push({ id, recordedAt: times[0] ?? "", values, takenBy });
  }
  return readings.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}
