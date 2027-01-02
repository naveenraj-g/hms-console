import { z } from "zod";
import { clinicClock, clinicLocalToInstant } from "@/modules/shared/entities/datetime";
import { encodeMessageKey } from "@/modules/shared/entities/validation/messages";
import { VITAL_CHOICES, type ReadingPerson } from "@/modules/shared/entities/vitals";

/**
 * What the nurse writes on an inpatient's paper charts (TPR chart, bedside chart, nurses' notes with the pain scale, nurses'
 * report chart), as ONE "round": a time, any of the measurements below, and the notes. Every part is optional. The charts
 * are views of the same rounds, so a temperature is written once and shown on all of them.
 *
 * A stay's chart day runs from 7 AM to 7 AM (the nurses' three shifts: 7-1, 1-7, 7-7), so a night shift is never split.
 */

/** The groups the form and the charts put the numbers in. */
export const ROUND_GROUPS = ["vitals", "consciousness", "intake", "output"] as const;
export type RoundGroup = (typeof ROUND_GROUPS)[number];

/**
 * The numbers of a round. `name` is the form field (and the label key under `nurse.stay.fields`), `server` the name in the
 * Observation's identifier (never change it once records exist), `display` the English name saved in the record.
 * The ranges only catch typing mistakes; the save action checks them again with the same schema.
 */
export const ROUND_FIELDS = [
  { name: "temperature", server: "temperature", display: "Body temperature", unit: "°F", min: 80, max: 115, step: "0.1", group: "vitals", category: "vital-signs" },
  { name: "pulse", server: "pulse", display: "Heart rate", unit: "/min", min: 20, max: 300, step: "1", group: "vitals", category: "vital-signs" },
  { name: "respiratoryRate", server: "respiratory_rate", display: "Respiratory rate", unit: "/min", min: 4, max: 80, step: "1", group: "vitals", category: "vital-signs" },
  { name: "systolic", server: "systolic", display: "Systolic blood pressure", unit: "mm Hg", min: 40, max: 300, step: "1", group: "vitals", category: "vital-signs" },
  { name: "diastolic", server: "diastolic", display: "Diastolic blood pressure", unit: "mm Hg", min: 20, max: 200, step: "1", group: "vitals", category: "vital-signs" },
  { name: "spo2", server: "spo2", display: "Oxygen saturation", unit: "%", min: 30, max: 100, step: "1", group: "vitals", category: "vital-signs" },
  { name: "oxygenFlow", server: "oxygen_flow", display: "Inhaled oxygen flow rate", unit: "L/min", min: 0, max: 60, step: "0.5", group: "vitals", category: "vital-signs" },
  { name: "weight", server: "weight", display: "Body weight", unit: "kg", min: 0.5, max: 500, step: "0.1", group: "vitals", category: "vital-signs" },
  { name: "gcs", server: "gcs", display: "Glasgow coma scale total", unit: "/15", min: 3, max: 15, step: "1", group: "consciousness", category: "survey" },
  { name: "painScore", server: "pain_score", display: "Pain severity score", unit: "/10", min: 0, max: 10, step: "1", group: "consciousness", category: "survey" },
  { name: "intakeOral", server: "intake_oral", display: "Oral intake", unit: "ml", min: 0, max: 5000, step: "1", group: "intake", category: "intake-output" },
  { name: "intakeIv", server: "intake_iv", display: "Intravenous intake", unit: "ml", min: 0, max: 5000, step: "1", group: "intake", category: "intake-output" },
  { name: "outputUrine", server: "output_urine", display: "Urine output", unit: "ml", min: 0, max: 5000, step: "1", group: "output", category: "intake-output" },
  { name: "outputDrain", server: "output_drain", display: "Drain output", unit: "ml", min: 0, max: 5000, step: "1", group: "output", category: "intake-output" },
  { name: "outputOther", server: "output_other", display: "Other output (vomit, stool)", unit: "ml", min: 0, max: 5000, step: "1", group: "output", category: "intake-output" },
] as const;

/** Consciousness on the bedside chart: Alert, responds to Voice, responds to Pain, Unresponsive. */
export const CONSCIOUSNESS_CHOICE = {
  name: "consciousness",
  server: "consciousness",
  options: [
    { value: "alert", text: "Alert" },
    { value: "voice", text: "Responds to voice" },
    { value: "pain", text: "Responds to pain" },
    { value: "unresponsive", text: "Unresponsive" },
  ],
} as const;

/** Lists the nurse picks from: oxygen support (shared with the outpatient vitals) and consciousness. */
export const ROUND_CHOICES = [VITAL_CHOICES.find((choice) => choice.name === "oxygenSupport")!, CONSCIOUSNESS_CHOICE] as const;

/** The notes: complaints and remarks go with a set of measurements, the shift report stands alone. */
export const ROUND_NOTES = [
  { name: "complaints", server: "complaints", display: "Complaints", max: 1000 },
  { name: "remarks", server: "remarks", display: "Remarks", max: 1000 },
  { name: "shiftReport", server: "shift_report", display: "Shift report", max: 3000 },
] as const;

export type RoundFieldName = (typeof ROUND_FIELDS)[number]["name"];
export type RoundChoiceName = (typeof ROUND_CHOICES)[number]["name"];
export type RoundNoteName = (typeof ROUND_NOTES)[number]["name"];
export type RoundValues = Record<RoundFieldName | RoundChoiceName | RoundNoteName, string>;

export const emptyRound = (): RoundValues =>
  Object.fromEntries([...ROUND_FIELDS.map((item) => item.name), ...ROUND_CHOICES.map((item) => item.name), ...ROUND_NOTES.map((item) => item.name)].map((name) => [name, ""])) as RoundValues;

/** One set of measurements and notes written together. */
export interface Round {
  id: string;
  /** When it was taken (ISO instant). */
  recordedAt: string;
  values: RoundValues;
  /** The logged-in nurse who wrote it, as saved on the Observations; null when none is recorded. */
  takenBy: ReadingPerson | null;
  /** The other people named as performer on its Observations: whoever changed it later (the performer list is one to many). */
  changedBy: ReadingPerson[];
}

/** The rounds of one chart day, newest first. */
export interface StayChart {
  stayId: string;
  /** The chart day (YYYY-MM-DD): from 7 AM that day to 7 AM the next. */
  day: string;
  /** Newest first. */
  rounds: Round[];
  /** The stay is over: no more rounds or changes. */
  locked: boolean;
  /** The newest weight in the chart day, for the header; "" when none. */
  weight: string;
}

// ───────────────────────── shifts and chart days ─────────────────────────

export const SHIFTS = ["morning", "afternoon", "night"] as const;
export type Shift = (typeof SHIFTS)[number];
/** The hours (clinic time) each shift starts at: 7-1, 1-7 and 7 PM to 7 AM. */
export const SHIFT_STARTS: Record<Shift, number> = { morning: 7, afternoon: 13, night: 19 };
export const CHART_DAY_START_HOUR = 7;

const pad = (value: number) => String(value).padStart(2, "0");

/** The shift a time falls in, by the clinic's clock. */
export function shiftOf(instant: string): Shift {
  const hour = Number(clinicClock.custom(instant, "H"));
  if (hour >= 19 || hour < 7) return "night";
  return hour >= 13 ? "afternoon" : "morning";
}

/** The chart day (YYYY-MM-DD) a time belongs to: before 7 AM it is still the previous day's night shift. */
export function chartDayOf(instant: string): string {
  const [year, month, day, hour] = clinicClock.custom(instant, "yyyy-M-d-H").split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (hour < CHART_DAY_START_HOUR) date.setUTCDate(date.getUTCDate() - 1);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export const CHART_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The chart day shifted by `days` (YYYY-MM-DD). */
export function addChartDays(day: string, days: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const moved = new Date(Date.UTC(year, month - 1, date + days));
  return `${moved.getUTCFullYear()}-${pad(moved.getUTCMonth() + 1)}-${pad(moved.getUTCDate())}`;
}

/** The two instants a chart day lies between: 7 AM that day (included) and 7 AM the next day (not included). */
export function chartDayWindow(day: string): { from: string; to: string } {
  return { from: clinicLocalToInstant(`${day}T${pad(CHART_DAY_START_HOUR)}:00`), to: clinicLocalToInstant(`${addChartDays(day, 1)}T${pad(CHART_DAY_START_HOUR)}:00`) };
}

/** The chart day shown when the address names none (or a bad one): the one the clinic is in now. */
export const currentChartDay = (): string => chartDayOf(new Date().toISOString());

// ───────────────────────── worked-out values ─────────────────────────

const toNumber = (text: string): number | null => (text.trim() !== "" && Number.isFinite(Number(text)) ? Number(text) : null);

/** Intake or output of a round in ml: the sum of its parts, or null when none was written. */
export function roundTotal(values: RoundValues, group: "intake" | "output"): number | null {
  const parts = ROUND_FIELDS.filter((field) => field.group === group).map((field) => toNumber(values[field.name]));
  const found = parts.filter((part): part is number => part !== null);
  return found.length === 0 ? null : found.reduce((sum, part) => sum + part, 0);
}

export interface ShiftTotals {
  shift: Shift;
  intake: number;
  output: number;
  rounds: number;
}

/** Intake and output per shift of the chart day (a shift with no rounds is still listed, with zeros). */
export function shiftTotals(rounds: Round[]): ShiftTotals[] {
  return SHIFTS.map((shift) => {
    // A round that is only a shift report holds no measurements, so it is not counted as a round.
    const mine = rounds.filter((round) => shiftOf(round.recordedAt) === shift && ROUND_FIELDS.some((field) => round.values[field.name] !== "") || (shiftOf(round.recordedAt) === shift && (round.values.complaints !== "" || round.values.remarks !== "")));
    return {
      shift,
      intake: mine.reduce((sum, round) => sum + (roundTotal(round.values, "intake") ?? 0), 0),
      output: mine.reduce((sum, round) => sum + (roundTotal(round.values, "output") ?? 0), 0),
      rounds: mine.length,
    };
  });
}

// ───────────────────────── the form's schema ─────────────────────────

function measure(field: (typeof ROUND_FIELDS)[number]) {
  return z
    .string()
    .trim()
    .max(12)
    .superRefine((value, context) => {
      if (value === "") return;
      const number = Number(value);
      if (!Number.isFinite(number)) context.addIssue({ code: "custom", message: "validation.invalidType" });
      else if (number < field.min) context.addIssue({ code: "custom", message: encodeMessageKey("validation.min", { min: field.min }) });
      else if (number > field.max) context.addIssue({ code: "custom", message: encodeMessageKey("validation.max", { max: field.max }) });
    });
}

const pick = (options: readonly { value: string }[]) => z.string().refine((value) => value === "" || options.some((option) => option.value === value), "validation.invalidType");

const numbers = Object.fromEntries(ROUND_FIELDS.map((field) => [field.name, measure(field)])) as Record<RoundFieldName, ReturnType<typeof measure>>;
const picks = Object.fromEntries(ROUND_CHOICES.map((item) => [item.name, pick(item.options)])) as Record<RoundChoiceName, ReturnType<typeof pick>>;
const notes = Object.fromEntries(ROUND_NOTES.map((item) => [item.name, z.string().trim().max(item.max)])) as Record<RoundNoteName, z.ZodString>;

/**
 * The round form, shared by the browser and the server action. `roundId` is empty for a new round. Both blood pressure values
 * come together. `takenAt` is a date and time with its offset (what the picker gives), or empty for "now".
 */
export const SaveRoundSchema = z
  .object({
    stayId: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
    roundId: z.string().regex(/^[A-Za-z0-9\-.]{0,32}$/),
    /** The chart day (YYYY-MM-DD) of the round being changed, so the server looks only there; empty for a new round. */
    day: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
    takenAt: z.string().max(40).refine((value) => value === "" || !Number.isNaN(Date.parse(value)), "validation.invalidType"),
    ...numbers,
    ...picks,
    ...notes,
  })
  .superRefine((value, context) => {
    // A new round needs at least one thing (changing one may clear them all, which withdraws it).
    const anything = ROUND_FIELDS.some((field) => value[field.name] !== "") || ROUND_CHOICES.some((item) => value[item.name] !== "") || ROUND_NOTES.some((item) => value[item.name] !== "");
    if (value.roundId === "" && !anything) {
      // On the first field of the full form and on the shift report box, so it shows whichever of the two forms is open.
      for (const path of [ROUND_FIELDS[0].name, "shiftReport"]) context.addIssue({ code: "custom", path: [path], message: "validation.required" });
    }
    for (const [here, other] of [["systolic", "diastolic"], ["diastolic", "systolic"]] as const) {
      if (value[other] !== "" && value[here] === "") context.addIssue({ code: "custom", path: [here], message: "validation.required" });
    }
    if (value.systolic !== "" && value.diastolic !== "" && Number(value.systolic) <= Number(value.diastolic)) {
      context.addIssue({ code: "custom", path: ["systolic"], message: "validation.invalidType" });
    }
  });
export type SaveRoundInput = z.infer<typeof SaveRoundSchema>;

// ───────────────────────── the ward list ─────────────────────────

/** One patient in a bed, as the nurse's ward list shows it. */
export interface WardStay {
  id: string;
  patient: { id: string; name: string; identifier: string; gender: string; age: string };
  /** The ward, room or bed ("" when none is recorded). */
  place: string;
  /** When the patient was admitted (ISO). */
  since: string;
  reason: string;
  /** The doctor who asked for the admission. */
  doctor: string;
  /** When a round was last written for this stay (ISO), or "" when none; null when it could not be read. */
  lastRoundAt: string | null;
}

/** One stay with what its header and chart pages need. */
export interface StayHeader {
  id: string;
  status: string;
  patient: WardStay["patient"];
  place: string;
  since: string;
  end: string;
  reason: string;
  doctor: string;
}

/** Vitals are due this long after the last round (the paper chart is filled in every 4 hours). */
export const ROUND_EVERY_HOURS = 4;
