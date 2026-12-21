import { LIFESTYLE_CHOICES, LIFESTYLE_COMMENT, LIFESTYLE_NUMBERS, emptyLifestyle, type LifestyleEntry, type LifestyleValues } from "@/modules/shared/entities/lifestyle";
import type { ReadingPerson } from "@/modules/shared/entities/vitals";
import type { ObservationNode } from "@/modules/shared/server/vitals/vitals.mapping";

/**
 * Lifestyle habits as FHIR R4 Observations (category `social-history`). Pure functions, no I/O.
 *
 * One Observation per habit. An ENTRY is one set of habits taken together at a visit: its Observations share an identifier
 * `urn:hms:lifestyle|<appointment>:<entry>:<habit>`. Plain text only (`code.text`, a unit without a code system), like the vitals.
 */

export const LIFESTYLE_IDENTIFIER_SYSTEM = "urn:hms:lifestyle";
export const LIFESTYLE_CATEGORY = "social-history";
const CATEGORY_SYSTEM = "http://terminology.hl7.org/CodeSystem/observation-category";

const NUMBERS = Object.fromEntries(LIFESTYLE_NUMBERS.map((field) => [field.server, field])) as Record<string, (typeof LIFESTYLE_NUMBERS)[number]>;
const CHOICES = Object.fromEntries(LIFESTYLE_CHOICES.map((choice) => [choice.server, choice])) as Record<string, (typeof LIFESTYLE_CHOICES)[number]>;
const COMMENT = LIFESTYLE_COMMENT.server;

/** The habits of an entry, by the name the identifier carries: numbers, or the chosen option's value, or the comment text. */
export type HabitValues = Record<string, number | string>;

/** The values of the form's fields (empty fields are left out), by the name the identifier carries. */
export function habitsOf(values: LifestyleValues): HabitValues {
  const habits: HabitValues = {};
  for (const field of LIFESTYLE_NUMBERS) if (values[field.name].trim() !== "") habits[field.server] = Number(values[field.name].trim());
  for (const choice of LIFESTYLE_CHOICES) if (values[choice.name].trim() !== "") habits[choice.server] = values[choice.name].trim();
  if (values.comment.trim() !== "") habits[COMMENT] = values.comment.trim();
  return habits;
}

/** The part of an Observation that holds the habit (also what an edit sends). */
export function habitBody(key: string, habits: HabitValues): Record<string, unknown> {
  if (key === COMMENT) return { valueString: String(habits[key]) };
  const choice = CHOICES[key];
  if (choice) {
    const option = choice.options.find((item) => item.value === habits[key]);
    return { valueCodeableConcept: { text: option?.text ?? String(habits[key]) } };
  }
  return { valueQuantity: { value: habits[key], unit: NUMBERS[key].unit } };
}

export interface NewHabitObservation {
  key: string;
  habits: HabitValues;
  entryId: string;
  appointmentId: string;
  patientId: string;
  encounterId: string;
  /** When the entry was taken (an ISO instant). */
  takenAt: string;
  /** Who recorded it: a FHIR reference and the person's name, saved with it as `display`. */
  performer: { reference: string; display?: string } | null;
}

const displayOf = (key: string): string => NUMBERS[key]?.display ?? CHOICES[key]?.display ?? (key === COMMENT ? LIFESTYLE_COMMENT.display : key);

export function newHabitObservation(input: NewHabitObservation): Record<string, unknown> {
  return {
    resourceType: "Observation",
    identifier: [{ system: LIFESTYLE_IDENTIFIER_SYSTEM, value: `${input.appointmentId}:${input.entryId}:${input.key}` }],
    status: "final",
    category: [{ coding: [{ system: CATEGORY_SYSTEM, code: LIFESTYLE_CATEGORY, display: "Social History" }] }],
    code: { text: displayOf(input.key) },
    subject: { reference: `Patient/${input.patientId}` },
    encounter: { reference: `Encounter/${input.encounterId}` },
    effectiveDateTime: input.takenAt,
    ...(input.performer ? { performer: [{ reference: input.performer.reference, ...(input.performer.display ? { display: input.performer.display } : {}) }] } : {}),
    ...habitBody(input.key, input.habits),
  };
}

function identifierParts(observation: ObservationNode): string[] {
  const found = observation.identifier?.find((identifier) => identifier.system === LIFESTYLE_IDENTIFIER_SYSTEM);
  return found?.value ? found.value.split(":") : [];
}

/** Which habit an Observation is, from its identifier (`<appointment>:<entry>:<habit>`); null when it is not one of ours. */
export function habitKeyOf(observation: ObservationNode): string | null {
  const key = identifierParts(observation).at(-1) ?? "";
  return key in NUMBERS || key in CHOICES || key === COMMENT ? key : null;
}

/** Which entry an Observation belongs to. */
export function entryOf(observation: ObservationNode): string {
  const parts = identifierParts(observation);
  return parts.length >= 3 ? parts[parts.length - 2] : "1";
}

const numberOf = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** The value an Observation holds, by habit name. */
export function readHabit(observation: ObservationNode): HabitValues {
  const key = habitKeyOf(observation);
  if (!key) return {};
  if (key === COMMENT) return observation.valueString ? { [key]: observation.valueString } : {};
  if (key in CHOICES) {
    const option = CHOICES[key].options.find((item) => item.text === observation.valueCodeableConcept?.text);
    return option ? { [key]: option.value } : {};
  }
  const value = numberOf(observation.valueQuantity?.value);
  return value !== null ? { [key]: value } : {};
}

/** True when the Observation is one of the lifestyle habits and still stands (not marked as a mistake). */
export const isHabit = (observation: ObservationNode): boolean => observation.status !== "entered-in-error" && habitKeyOf(observation) !== null;

/** The entries the Observations make up, newest first. */
export function entriesOf(observations: ObservationNode[]): LifestyleEntry[] {
  const grouped = new Map<string, ObservationNode[]>();
  for (const observation of observations) grouped.set(entryOf(observation), [...(grouped.get(entryOf(observation)) ?? []), observation]);
  const entries: LifestyleEntry[] = [];
  for (const [id, group] of grouped) {
    const values = emptyLifestyle();
    for (const observation of group) {
      const habits = readHabit(observation);
      for (const field of LIFESTYLE_NUMBERS) if (field.server in habits) values[field.name] = String(habits[field.server]);
      for (const choice of LIFESTYLE_CHOICES) if (choice.server in habits) values[choice.name] = String(habits[choice.server]);
      if (COMMENT in habits) values.comment = String(habits[COMMENT]);
    }
    const times = group.map((observation) => observation.effectiveDateTime ?? "").sort();
    const performer = group.flatMap((observation) => observation.performer ?? []).find((item) => item.reference);
    const takenBy: ReadingPerson | null = performer?.reference ? { name: performer.display ?? "", references: [performer.reference] } : null;
    entries.push({ id, recordedAt: times[0] ?? "", values, takenBy });
  }
  return entries.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}
