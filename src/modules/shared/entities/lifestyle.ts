import type { ReadingPerson } from "./vitals";

/** Lifestyle habits as the nurse records them each visit and the doctor reads them. Shared by both screens. */

/**
 * The habits recorded as a number. `name` is the form field (and the label key under `lifestyle.fields`), `server` the
 * habit's name in the Observation's identifier, `display` the English wording saved in the record (`code.text`). The
 * ranges only catch typing mistakes; the save action checks them again with the same schema.
 */
export const LIFESTYLE_NUMBERS = [
  { name: "smokingPacks", server: "smoking_packs", display: "Cigarette packs per day", unit: "packs/day", min: 0, max: 10, step: "0.1" },
  { name: "smokingYears", server: "smoking_years", display: "Years of smoking", unit: "years", min: 0, max: 90, step: "1" },
  { name: "alcoholUnits", server: "alcohol_units", display: "Alcohol units per week", unit: "units/week", min: 0, max: 200, step: "1" },
  { name: "activityMinutes", server: "activity_minutes", display: "Physical activity per week", unit: "min/week", min: 0, max: 3000, step: "5" },
  { name: "sleepHours", server: "sleep_hours", display: "Sleep per night", unit: "h", min: 0, max: 24, step: "0.5" },
  { name: "waterIntake", server: "water_intake", display: "Water intake per day", unit: "L/day", min: 0, max: 15, step: "0.1" },
  { name: "caffeineCups", server: "caffeine_cups", display: "Caffeinated drinks per day", unit: "cups/day", min: 0, max: 30, step: "1" },
] as const;

/**
 * The habits picked from a short list. `value` is what the form carries, `text` the English wording saved in the record
 * (`valueCodeableConcept.text`, no coding: a made-up coding makes the FHIR server ask an outside terminology server).
 * Screens show the translated `lifestyle.choices.<value>`. First drafts: the clinic's own lists replace these.
 */
export const LIFESTYLE_CHOICES = [
  {
    name: "smoking",
    server: "smoking",
    display: "Smoking status",
    options: [
      { value: "never", text: "Never smoked" },
      { value: "former", text: "Former smoker" },
      { value: "current", text: "Current smoker" },
    ],
  },
  {
    name: "tobaccoChewing",
    server: "tobacco_chewing",
    display: "Tobacco chewing",
    options: [
      { value: "never", text: "Never chewed" },
      { value: "former", text: "Former user" },
      { value: "current", text: "Current user" },
    ],
  },
  {
    name: "alcohol",
    server: "alcohol",
    display: "Alcohol use",
    options: [
      { value: "never", text: "Never drinks" },
      { value: "occasional", text: "Occasional" },
      { value: "regular", text: "Regular" },
    ],
  },
  {
    name: "diet",
    server: "diet",
    display: "Diet",
    options: [
      { value: "vegetarian", text: "Vegetarian" },
      { value: "non-vegetarian", text: "Non-vegetarian" },
      { value: "mixed", text: "Mixed" },
    ],
  },
  {
    name: "activity",
    server: "activity",
    display: "Physical activity level",
    options: [
      { value: "sedentary", text: "Sedentary" },
      { value: "light", text: "Light" },
      { value: "moderate", text: "Moderate" },
      { value: "active", text: "Active" },
    ],
  },
  {
    name: "stress",
    server: "stress",
    display: "Stress level",
    options: [
      { value: "low", text: "Low" },
      { value: "moderate", text: "Moderate" },
      { value: "high", text: "High" },
    ],
  },
] as const;

/** A free note on the whole entry. */
export const LIFESTYLE_COMMENT = { name: "comment", server: "comment", display: "Comment", max: 500 } as const;

export type LifestyleNumberName = (typeof LIFESTYLE_NUMBERS)[number]["name"];
export type LifestyleChoiceName = (typeof LIFESTYLE_CHOICES)[number]["name"];
export type LifestyleValues = Record<LifestyleNumberName | LifestyleChoiceName | typeof LIFESTYLE_COMMENT.name, string>;

export const emptyLifestyle = (): LifestyleValues =>
  Object.fromEntries([...LIFESTYLE_NUMBERS.map((field) => field.name), ...LIFESTYLE_CHOICES.map((choice) => choice.name), LIFESTYLE_COMMENT.name].map((name) => [name, ""])) as LifestyleValues;

/** One set of habits taken together at a visit. */
export interface LifestyleEntry {
  id: string;
  /** When it was taken (ISO instant). */
  recordedAt: string;
  values: LifestyleValues;
  /** Who recorded it; null when nobody is recorded. */
  takenBy: ReadingPerson | null;
}

/** Every entry of one appointment. */
export interface Lifestyle {
  /** The visit's Encounter; null until the first vitals or lifestyle entry is saved. */
  encounterId: string | null;
  /** Newest first. */
  entries: LifestyleEntry[];
  /** The visit is completed: no more entries or changes. */
  locked: boolean;
  /** The patient's newest entry from an EARLIER visit; only when this visit has none yet, and only for the doctor's screen. */
  lastVisit?: LifestyleEntry | null;
}

/** The newest entry, or null when there is none (the list is newest first). */
export const latestEntry = (lifestyle: Lifestyle): LifestyleEntry | null => lifestyle.entries[0] ?? null;
