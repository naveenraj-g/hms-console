import { testDefinition, type Analyte } from "./tests";

/**
 * What a test needs, read from its ActivityDefinition (the sample from the SpecimenDefinition, the result values from the
 * ObservationDefinitions). Plain data in the shape the screens use; all FHIR knowledge is in the infrastructure layer.
 */

/** One value the technician enters, with the range it is judged against. */
export interface LabAnalyte {
  /** The name on the report; also the key the value is saved under. */
  name: string;
  /** LOINC code of the value; empty for the built-in fallback. */
  code: string;
  /** number: a measurement; choice: Negative or Positive; text: free text (a colour, a description). */
  kind: "number" | "choice" | "text";
  /** Shown unit (already made readable: 10³/µL, not 10*3/uL). */
  unit: string;
  decimals: number | null;
  /** The reference ranges that apply to adults; a missing `low` or `high` is open-ended. */
  ranges: { gender: "male" | "female" | ""; low: number | null; high: number | null }[];
  /** For `choice`: the first answer is the normal one. */
  choices: string[];
  method: string;
}

/** How to take and handle the sample, as the laboratory's own definition says. All lines are the definition's own words. */
export interface LabSampleGuide {
  /** The kind of sample to take, short ("Serum"), to fill the type box. */
  sampleType: string;
  container: string;
  /** What is in the tube (an additive such as EDTA), empty for a plain tube. */
  additive: string;
  /** How the sample is taken ("Venipuncture"). */
  method: string;
  /** The planned volume in mL, as a number text ("5"), to pre-fill the volume taken. */
  volumeMl: string;
  volume: string;
  minimum: string;
  preparation: string[];
  requirement: string;
  handling: string[];
  rejection: string[];
  timing: string;
}

/** The test's own definition, when the order carries a code the clinic has a definition for. */
export interface LabDefinition {
  id: string;
  title: string;
  usage: string;
  /** LOINC code and LOINC's name for it. */
  code: string;
  officialName: string;
}

/** What a radiologist writes for a scan that has no values of its own: free text, in this order. The impression goes in the report. */
export const IMAGING_SECTIONS: LabAnalyte[] = ["Technique", "Findings"].map((name) => ({ name, code: "", kind: "text", unit: "", decimals: null, ranges: [], choices: [], method: "" }));

export const NEGATIVE_POSITIVE = ["Negative", "Positive"];

/** UCUM units made readable. Anything not listed is shown as it is. */
const UNIT_TEXT: Record<string, string> = {
  "10*3/uL": "10³/µL",
  "10*6/uL": "10⁶/µL",
  "uL": "µL",
  "{INR}": "",
  "{sg}": "",
  "[pH]": "",
  "/[HPF]": "/HPF",
};
export const unitText = (ucum: string): string => UNIT_TEXT[ucum] ?? ucum;

/** The range that applies to this patient: the one for their sex, else the one for everybody. */
export function rangeOf(analyte: LabAnalyte, gender: "male" | "female"): { low: number | null; high: number | null } | null {
  const own = analyte.ranges.find((range) => range.gender === gender) ?? analyte.ranges.find((range) => range.gender === "");
  return own ? { low: own.low, high: own.high } : null;
}

/** "0.3 - 1.2", "up to 40", "at least 40", or the normal answer of a choice. */
export function rangeText(analyte: LabAnalyte, gender: "male" | "female"): string {
  if (analyte.kind === "choice") return analyte.choices[0] ?? "";
  const range = rangeOf(analyte, gender);
  if (!range) return "";
  if (range.low !== null && range.high !== null) return `${range.low} - ${range.high}`;
  if (range.high !== null) return `up to ${range.high}`;
  if (range.low !== null) return `at least ${range.low}`;
  return "";
}

/** H or L outside the range, A for an abnormal choice, nothing when normal or without a range. */
export function flagOf(analyte: LabAnalyte, gender: "male" | "female", value: string): "H" | "L" | "A" | null {
  if (!value) return null;
  if (analyte.kind === "choice") return value === analyte.choices[0] ? null : "A";
  if (analyte.kind !== "number") return null;
  const range = rangeOf(analyte, gender);
  if (!range) return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  if (range.low !== null && number < range.low) return "L";
  if (range.high !== null && number > range.high) return "H";
  return null;
}

/** The built-in demo list as analytes: used for an order that has no definition (typed by hand, or not in the clinic's list). */
export const fallbackAnalytes = (testName: string): LabAnalyte[] =>
  testDefinition(testName).analytes.map((analyte: Analyte) => ({
    name: analyte.name,
    code: "",
    kind: analyte.choices ? "choice" : analyte.unit ? "number" : "text",
    unit: analyte.unit ?? "",
    decimals: null,
    ranges: [
      ...(analyte.range ? [{ gender: analyte.female ? ("male" as const) : ("" as const), low: analyte.range[0], high: analyte.range[1] }] : []),
      ...(analyte.female ? [{ gender: "female" as const, low: analyte.female[0], high: analyte.female[1] }] : []),
    ],
    choices: analyte.choices ?? [],
    method: "",
  }));
