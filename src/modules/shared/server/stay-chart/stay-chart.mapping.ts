import type { ReadingPerson } from "@/modules/shared/entities/vitals";
import type { ObservationNode } from "@/modules/shared/server/vitals/vitals.mapping";
import { ROUND_CHOICES, ROUND_FIELDS, ROUND_NOTES, emptyRound, type Round, type RoundValues } from "@/modules/shared/entities/stay-chart";

/**
 * A round of an inpatient stay as FHIR R4 Observations. Pure functions, no I/O.
 *
 * One Observation per measurement (blood pressure is one with two components, a note is one with `valueString`); a round is
 * the Observations that share the identifier `urn:hms:stay-chart|<stay>:<round>:<measurement>`. The stay IS the Encounter, so
 * every Observation points at it. Text only (no code system): a coding the FHIR server does not know is checked against an
 * outside terminology server, which is slow. When LOINC is loaded the `coding` is added here and nowhere else.
 */

export const STAY_CHART_SYSTEM = "urn:hms:stay-chart";
const CATEGORY_SYSTEM = "http://terminology.hl7.org/CodeSystem/observation-category";
export const BLOOD_PRESSURE = "blood_pressure";

type Spec = { display: string; category: "vital-signs" | "survey" | "intake-output" | "nursing-note"; kind: "quantity" | "choice" | "text"; unit?: string };

const SPECS: Record<string, Spec> = {
  [BLOOD_PRESSURE]: { display: "Blood pressure", category: "vital-signs", kind: "quantity" },
  ...Object.fromEntries(
    ROUND_FIELDS.filter((field) => field.name !== "systolic" && field.name !== "diastolic").map((field) => [field.server, { display: field.display, category: field.category, kind: "quantity", unit: field.unit } satisfies Spec]),
  ),
  ...Object.fromEntries(ROUND_CHOICES.map((choice) => [choice.server, { display: choice.name === "oxygenSupport" ? "Oxygen supplementation" : "Level of consciousness", category: choice.name === "oxygenSupport" ? "vital-signs" : "survey", kind: "choice" } satisfies Spec])),
  ...Object.fromEntries(ROUND_NOTES.map((note) => [note.server, { display: note.display, category: "nursing-note", kind: "text" } satisfies Spec])),
};
const CHOICES = Object.fromEntries(ROUND_CHOICES.map((choice) => [choice.server, choice])) as Record<string, (typeof ROUND_CHOICES)[number]>;
const SYSTOLIC = ROUND_FIELDS.find((field) => field.name === "systolic")!;
const DIASTOLIC = ROUND_FIELDS.find((field) => field.name === "diastolic")!;

/** What a set of values needs: `{ measurement: { name: value } }` (blood pressure takes both values). Empty values are left out. */
export function wantedOf(values: RoundValues): Record<string, Record<string, string>> {
  const groups: Record<string, Record<string, string>> = {};
  for (const field of ROUND_FIELDS) {
    const text = values[field.name].trim();
    if (text === "" || field.name === "systolic" || field.name === "diastolic") continue;
    groups[field.server] = { [field.server]: text };
  }
  if (values.systolic.trim() !== "" && values.diastolic.trim() !== "") groups[BLOOD_PRESSURE] = { systolic: values.systolic.trim(), diastolic: values.diastolic.trim() };
  for (const choice of ROUND_CHOICES) if (values[choice.name].trim() !== "") groups[choice.server] = { [choice.server]: values[choice.name].trim() };
  for (const note of ROUND_NOTES) if (values[note.name].trim() !== "") groups[note.server] = { [note.server]: values[note.name].trim() };
  return groups;
}

/** The part of an Observation that holds the measurement (also what an edit sends). */
export function valueBody(key: string, group: Record<string, string>): Record<string, unknown> {
  if (key === BLOOD_PRESSURE) {
    return {
      component: [
        { code: { text: SYSTOLIC.display }, valueQuantity: { value: Number(group.systolic), unit: "mm[Hg]" } },
        { code: { text: DIASTOLIC.display }, valueQuantity: { value: Number(group.diastolic), unit: "mm[Hg]" } },
      ],
    };
  }
  const spec = SPECS[key];
  if (spec.kind === "text") return { valueString: group[key] };
  if (spec.kind === "choice") return { valueCodeableConcept: { text: CHOICES[key].options.find((option) => option.value === group[key])?.text ?? group[key] } };
  return { valueQuantity: { value: Number(group[key]), ...(spec.unit ? { unit: spec.unit } : {}) } };
}

const categoryOf = (spec: Spec): Record<string, unknown> => {
  if (spec.category === "vital-signs") return { coding: [{ system: CATEGORY_SYSTEM, code: "vital-signs", display: "Vital Signs" }] };
  if (spec.category === "survey") return { coding: [{ system: CATEGORY_SYSTEM, code: "survey", display: "Survey" }] };
  return { text: spec.category === "intake-output" ? "Intake and output" : "Nursing note" };
};

export interface NewRoundObservation {
  key: string;
  group: Record<string, string>;
  roundId: string;
  stayId: string;
  patientId: string;
  takenAt: string;
  performer: { reference: string; display?: string };
}

export function newObservation(input: NewRoundObservation): Record<string, unknown> {
  const spec = SPECS[input.key];
  return {
    resourceType: "Observation",
    identifier: [{ system: STAY_CHART_SYSTEM, value: `${input.stayId}:${input.roundId}:${input.key}` }],
    status: "final",
    category: [categoryOf(spec)],
    code: { text: spec.display },
    subject: { reference: `Patient/${input.patientId}` },
    encounter: { reference: `Encounter/${input.stayId}` },
    effectiveDateTime: input.takenAt,
    performer: [{ reference: input.performer.reference, ...(input.performer.display ? { display: input.performer.display } : {}) }],
    ...valueBody(input.key, input.group),
  };
}

function parts(observation: ObservationNode): string[] {
  const found = observation.identifier?.find((identifier) => identifier.system === STAY_CHART_SYSTEM);
  return found?.value ? found.value.split(":") : [];
}

/** Which measurement an Observation is, from its identifier; null when it is not a round's. */
export function keyOf(observation: ObservationNode): string | null {
  const key = parts(observation).at(-1) ?? "";
  return key in SPECS ? key : null;
}

export const roundIdOf = (observation: ObservationNode): string => parts(observation).at(-2) ?? "";

/** A round's Observation that still stands (not marked as a mistake). */
export const isRoundObservation = (observation: ObservationNode): boolean => observation.status !== "entered-in-error" && keyOf(observation) !== null;

const text = (value: number | string | null | undefined): string => (value === null || value === undefined ? "" : String(value));

/** The values an Observation holds, by form field name. */
export function readValues(observation: ObservationNode): Partial<RoundValues> {
  const key = keyOf(observation);
  if (!key) return {};
  if (key === BLOOD_PRESSURE) {
    const found: Partial<RoundValues> = {};
    for (const component of observation.component ?? []) {
      if (component.code?.text === SYSTOLIC.display) found.systolic = text(component.valueQuantity?.value);
      else if (component.code?.text === DIASTOLIC.display) found.diastolic = text(component.valueQuantity?.value);
    }
    return found;
  }
  const field = ROUND_FIELDS.find((item) => item.server === key);
  if (field) return { [field.name]: text(observation.valueQuantity?.value) };
  const choice = CHOICES[key];
  if (choice) {
    const option = choice.options.find((item) => item.text === observation.valueCodeableConcept?.text);
    return option ? { [choice.name]: option.value } : {};
  }
  const note = ROUND_NOTES.find((item) => item.server === key);
  return note ? { [note.name]: observation.valueString ?? "" } : {};
}

/** The rounds the Observations make up, newest first. Who wrote one is its Observation's performer. */
export function roundsOf(observations: ObservationNode[]): Round[] {
  const grouped = new Map<string, ObservationNode[]>();
  for (const observation of observations) grouped.set(roundIdOf(observation), [...(grouped.get(roundIdOf(observation)) ?? []), observation]);
  const rounds: Round[] = [];
  for (const [id, group] of grouped) {
    const values = emptyRound();
    for (const observation of group) Object.assign(values, readValues(observation));
    const times = group.map((observation) => observation.effectiveDateTime ?? "").sort();
    // The first performer is who wrote the round; anyone added after that changed it.
    const people = new Map<string, ReadingPerson>();
    for (const observation of group) for (const item of observation.performer ?? []) if (item.reference && !people.has(item.reference)) people.set(item.reference, { name: item.display ?? "", references: [item.reference] });
    const [takenBy = null, ...changedBy] = [...people.values()];
    rounds.push({ id, recordedAt: times[0] ?? "", values, takenBy, changedBy });
  }
  return rounds.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

/**
 * The performer list after `editor` changed an Observation: the people already on it stay, the editor is added when not there yet
 * (performer is one to many). Null when the editor is already on it, so nothing needs sending. A merge-patch replaces the whole list,
 * which is why the existing ones are sent back.
 */
export function withEditor(current: ObservationNode, editor: { reference: string; display?: string }): { reference: string; display?: string }[] | null {
  const existing = (current.performer ?? []).flatMap((item) => (item.reference ? [{ reference: item.reference, ...(item.display ? { display: item.display } : {}) }] : []));
  if (existing.some((item) => item.reference === editor.reference)) return null;
  return [...existing, editor];
}
