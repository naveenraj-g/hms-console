import type { ItemData } from "./note";

/**
 * How a medicine's dosage is entered: numbers and codes, not a sentence. The HMS server turns them into FHIR
 * (`Dosage.doseAndRate`, `Dosage.timing.repeat`, `Dosage.route`, `MedicationRequest.dispenseRequest`).
 *
 * The lists below are HL7's own: UnitsOfTime (a required binding, UCUM codes) for how often and for how long, and SNOMED CT
 * route codes (HL7's route-codes value set is a SNOMED hierarchy that the terminology service holds only as its root, so
 * the usual routes are listed here with their real codes). Priority and course of therapy come from the terminology
 * service itself (the form's pickers), not from here.
 */

/** What one dose is counted in. Stored as this word; `ml`, `mg` and `g` also get their UCUM code on the server. */
export const DOSE_UNITS = ["tablet", "capsule", "ml", "mg", "g", "drop", "puff", "sachet", "teaspoon", "unit"] as const;
export type DoseUnit = (typeof DOSE_UNITS)[number];
export const isDoseUnit = (value: string): value is DoseUnit => (DOSE_UNITS as readonly string[]).includes(value);

/** How often is counted per hour, day, week or month (HL7 UnitsOfTime, UCUM codes). */
export const PERIOD_UNITS = ["h", "d", "wk", "mo"] as const;
export type PeriodUnit = (typeof PERIOD_UNITS)[number];
export const isPeriodUnit = (value: string): value is PeriodUnit => (PERIOD_UNITS as readonly string[]).includes(value);

/** A course lasts days, weeks or months. */
export const DURATION_UNITS = ["d", "wk", "mo"] as const;
export type DurationUnit = (typeof DURATION_UNITS)[number];
export const isDurationUnit = (value: string): value is DurationUnit => (DURATION_UNITS as readonly string[]).includes(value);

/** The usual routes, with their SNOMED CT codes and SNOMED's names (stored as the route's coding). */
export const ROUTES = [
  { key: "oral", code: "26643006", name: "Oral route" },
  { key: "sublingual", code: "37839007", name: "Sublingual route" },
  { key: "intravenous", code: "47625008", name: "Intravenous route" },
  { key: "intramuscular", code: "78421000", name: "Intramuscular route" },
  { key: "subcutaneous", code: "34206005", name: "Subcutaneous route" },
  { key: "topical", code: "6064005", name: "Topical route" },
  { key: "transdermal", code: "45890007", name: "Transdermal route" },
  { key: "rectal", code: "37161004", name: "Rectal route" },
  { key: "nasal", code: "46713006", name: "Nasal route" },
  { key: "inhalation", code: "447694001", name: "Respiratory tract route" },
  { key: "ophthalmic", code: "54485002", name: "Ophthalmic route" },
  { key: "otic", code: "10547007", name: "Otic route" },
  { key: "vaginal", code: "16857009", name: "Vaginal route" },
] as const;
export type RouteKey = (typeof ROUTES)[number]["key"];
export const routeByCode = (code: string | undefined) => ROUTES.find((route) => route.code === code);

/**
 * When in the day, and how it relates to food: HL7 EventTiming (`Timing.repeat.when`, a required binding). M is breakfast,
 * D lunch and V dinner; AC is before, PC after, C with. The bare AC, PC and C mean "any meal". The doctor may pick several
 * ("after breakfast" and "after dinner"); they are stored as one comma-separated text, in the order of this list.
 */
export const WHEN_GROUPS = [
  { key: "dayTime", codes: ["MORN", "AFT", "EVE", "NIGHT", "WAKE", "HS"] },
  { key: "breakfast", codes: ["ACM", "PCM", "CM"] },
  { key: "lunch", codes: ["ACD", "PCD", "CD"] },
  { key: "dinner", codes: ["ACV", "PCV", "CV"] },
  { key: "anyMeal", codes: ["AC", "PC", "C"] },
] as const;
export const WHEN_CODES: readonly string[] = WHEN_GROUPS.flatMap((group) => group.codes);
export const isWhenCode = (value: string): boolean => WHEN_CODES.includes(value);

export const whenOf = (data: ItemData): string[] => (data.when ?? "").split(",").filter(isWhenCode);

/** The text to store for a set of chosen codes: known codes only, once each, in list order. Empty when none. */
export const joinWhen = (codes: Iterable<string>): string => {
  const chosen = new Set(codes);
  return WHEN_CODES.filter((code) => chosen.has(code)).join(",");
};

/** The codes that name a time of day (the Frequency choice) and those that relate a dose to food (the Food relation choice). */
export const DAY_TIME_CODES: readonly string[] = WHEN_GROUPS[0].codes;
export const FOOD_CODES: readonly string[] = ["AC", "PC", "C", "ACM", "PCM", "CM", "ACD", "PCD", "CD", "ACV", "PCV", "CV"];

/**
 * The usual frequencies as one choice, like a paper prescription: each is the times of day it names and how many doses a
 * day that is. The server accepts any times and numbers, so anything else is entered through "Other".
 */
export const FREQUENCY_PRESETS = [
  { key: "morning", codes: ["MORN"] },
  { key: "afternoon", codes: ["AFT"] },
  { key: "evening", codes: ["EVE"] },
  { key: "night", codes: ["NIGHT"] },
  { key: "waking", codes: ["WAKE"] },
  { key: "bedtime", codes: ["HS"] },
  { key: "morningNight", codes: ["MORN", "NIGHT"] },
  { key: "morningAfternoonNight", codes: ["MORN", "AFT", "NIGHT"] },
  { key: "fourTimes", codes: ["MORN", "AFT", "EVE", "NIGHT"] },
] as const;
export type FrequencyKey = (typeof FREQUENCY_PRESETS)[number]["key"];

/** The preset the stored times and count describe, if any (the count may be missing in notes saved without one). */
export function presetOf(data: ItemData) {
  const day = whenOf(data).filter((code) => DAY_TIME_CODES.includes(code));
  if (day.length === 0) return undefined;
  const count = data.frequency_count && data.frequency_count !== String(day.length) ? null : day.length;
  if (count === null || (data.period_value && data.period_value !== "1") || (data.period_unit && data.period_unit !== "d")) return undefined;
  return FREQUENCY_PRESETS.find((preset) => preset.codes.length === day.length && preset.codes.every((code) => day.includes(code)));
}

const DAYS_IN: Record<PeriodUnit | DurationUnit, number> = { h: 1 / 24, d: 1, wk: 7, mo: 30 };

/**
 * What the picked product is, read from its name: "Pantoprazole 40 mg tablet (delayed release)" is a tablet of 40 mg.
 * Only solid forms that are counted (tablet, capsule) are recognised; a combination ("A 40 mg + B 30 mg") is not, since one
 * strength cannot stand for it.
 */
export function productOf(name: string | undefined): { form: "tablet" | "capsule"; strengthMg: number } | null {
  if (!name || name.includes("+")) return null;
  const match = /(\d+(?:\.\d+)?)\s*(mg|g)\b[^()]*?\b(tablet|capsule)s?\b/i.exec(name);
  if (!match) return null;
  const strength = Number(match[1]) * (match[2].toLowerCase() === "g" ? 1000 : 1);
  return strength > 0 ? { form: match[3].toLowerCase() as "tablet" | "capsule", strengthMg: strength } : null;
}

const positive = (value: string | undefined): number | null => {
  const parsed = Number(value);
  return value && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

/**
 * One dose counted in what is handed over. A dose written in mg or g of a tablet or capsule of known strength becomes that many
 * tablets or capsules ("40 mg" of a "40 mg tablet" is 1 tablet); anything else stays as written.
 */
function doseInUnits(data: ItemData): { value: number; unit: string | undefined } | null {
  const dose = positive(data.dose_value);
  if (!dose) return null;
  const unit = data.dose_unit;
  if (unit === "mg" || unit === "g") {
    const product = productOf(data.display);
    if (product) return { value: (unit === "g" ? dose * 1000 : dose) / product.strengthMg, unit: product.form };
  }
  return { value: dose, unit };
}

/** What the total to give is counted in: tablets or capsules when the dose was in mg of such a product, else the dose's unit. */
export const quantityUnit = (data: ItemData): string | undefined => doseInUnits(data)?.unit ?? data.dose_unit;

/**
 * The total to give, worked out the way a pharmacist would: dose x times per day x days, rounded up to a whole unit.
 * Null when something is missing, or when the medicine is only taken when needed (no total can be told then).
 */
export function derivedQuantity(data: ItemData): number | null {
  if (data.as_needed === "true") return null;
  const dose = doseInUnits(data)?.value ?? null;
  const count = positive(data.frequency_count);
  const period = positive(data.period_value) ?? 1;
  const length = positive(data.duration_value);
  const periodUnit = data.period_unit;
  const lengthUnit = data.duration_unit;
  if (!dose || !count || !length || !periodUnit || !lengthUnit || !isPeriodUnit(periodUnit) || !isDurationUnit(lengthUnit)) return null;
  const perDay = count / (period * DAYS_IN[periodUnit]);
  const total = Math.ceil(dose * perDay * length * DAYS_IN[lengthUnit] - 1e-9);
  return total >= 1 && total <= 1000 ? total : null;
}
