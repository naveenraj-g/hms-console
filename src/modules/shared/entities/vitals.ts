/** Vital signs as the nurse records them and the doctor reads them. Shared by both screens. */

/**
 * What is recorded as vitals. `name` is the form field (and the label key under `vitals.fields`), `server` the measurement's
 * name in the Observation's identifier (kept as it was first stored). Units are symbols, not words. The ranges only
 * catch typing mistakes (a pulse of 720); the save action checks them again with the same schema.
 */
export const VITAL_FIELDS = [
  { name: "temperature", server: "temperature", unit: "°F", min: 80, max: 115, step: "0.1" },
  { name: "pulse", server: "pulse", unit: "/min", min: 20, max: 300, step: "1" },
  { name: "respiratoryRate", server: "respiratory_rate", unit: "/min", min: 4, max: 80, step: "1" },
  { name: "spo2", server: "spo2", unit: "%", min: 30, max: 100, step: "1" },
  { name: "systolic", server: "systolic", unit: "mm Hg", min: 40, max: 300, step: "1" },
  { name: "diastolic", server: "diastolic", unit: "mm Hg", min: 20, max: 200, step: "1" },
  { name: "weight", server: "weight", unit: "kg", min: 0.5, max: 500, step: "0.1" },
  { name: "height", server: "height", unit: "cm", min: 20, max: 260, step: "0.1" },
  { name: "bloodSugarFasting", server: "blood_sugar_fasting", unit: "mg/dL", min: 20, max: 800, step: "1" },
  { name: "bloodSugarRandom", server: "blood_sugar_random", unit: "mg/dL", min: 20, max: 800, step: "1" },
  { name: "painScore", server: "pain_score", unit: "/10", min: 0, max: 10, step: "1" },
  { name: "hipToWaist", server: "hip_to_waist", unit: "", min: 0.3, max: 2, step: "0.01" },
  { name: "neckCircumference", server: "neck_circumference", unit: "cm", min: 15, max: 80, step: "0.1" },
] as const;

/**
 * Measurements the nurse picks from a short list. `value` is what the form and the Observation's coding carry,
 * `text` the English wording saved in the record (screens show the translated `vitals.choices.<name>.<value>`).
 * First drafts: the clinic's own lists replace these.
 */
export const VITAL_CHOICES = [
  {
    name: "capillaryRefill",
    server: "capillary_refill",
    options: [
      { value: "lt2", text: "Less than 2 seconds" },
      { value: "gt2", text: "More than 2 seconds" },
    ],
  },
  {
    name: "oxygenSupport",
    server: "oxygen_support",
    options: [
      { value: "room-air", text: "Room air" },
      { value: "nasal-cannula", text: "Nasal cannula" },
      { value: "face-mask", text: "Face mask" },
      { value: "non-rebreather", text: "Non-rebreather mask" },
      { value: "ventilator", text: "Ventilator" },
    ],
  },
] as const;

/** A free note on the whole reading. */
export const VITAL_COMMENT = { name: "comment", server: "comment", max: 500 } as const;

/** The numeric measurements (the names of `VITAL_FIELDS`). */
export type VitalName = (typeof VITAL_FIELDS)[number]["name"];
export type ChoiceName = (typeof VITAL_CHOICES)[number]["name"];
export type VitalValues = Record<VitalName | ChoiceName | typeof VITAL_COMMENT.name, string>;

export const emptyVitals = (): VitalValues =>
  Object.fromEntries([...VITAL_FIELDS.map((field) => field.name), ...VITAL_CHOICES.map((choice) => choice.name), VITAL_COMMENT.name].map((name) => [name, ""])) as VitalValues;

/** Who took a reading: the name read from the record now (so a changed name shows) and the references it was found through. */
export interface ReadingPerson {
  /** "" when the person's record could not be read (no permission, or deleted); the references are still shown. */
  name: string;
  /** `PractitionerRole/<id>` and/or `Practitioner/<id>`, as the Observation and the role point to them. */
  references: string[];
}

/** One set of vitals taken together. */
export interface VitalsReading {
  id: string;
  /** When it was taken (ISO instant). */
  recordedAt: string;
  values: VitalValues;
  /** Who took it; null for a reading with no performer (older readings, or an account not linked to a Practitioner). */
  takenBy: ReadingPerson | null;
}

/** Every reading of one appointment. */
export interface Vitals {
  /** The visit's Encounter; null until the first reading is saved. */
  encounterId: string | null;
  /** Newest first. */
  readings: VitalsReading[];
  /** The visit is completed: no more readings or changes. */
  locked: boolean;
  /**
   * The patient's newest reading from an EARLIER visit. Only filled in when this visit has no reading yet and only for
   * the doctor's screen, so it can be shown labelled as old (never as today's).
   */
  lastVisit?: VitalsReading | null;
}

/** Body mass index from weight (kg) and height (cm), or null until both are usable. */
export function bodyMassIndex(weight: string, height: string): string | null {
  const kilos = Number(weight);
  const metres = Number(height) / 100;
  if (!weight || !height || !Number.isFinite(kilos) || !Number.isFinite(metres) || kilos <= 0 || metres <= 0) return null;
  return (kilos / (metres * metres)).toFixed(1);
}

/** The newest reading, or null when there is none (the list is newest first). */
export const latestReading = (vitals: Vitals): VitalsReading | null => vitals.readings[0] ?? null;
