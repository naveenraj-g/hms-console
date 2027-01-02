import { z } from "zod";
import { clinicClock, clinicLocalToInstant } from "@/modules/shared/entities/datetime";
import type { ReadingPerson } from "@/modules/shared/entities/vitals";
import { addChartDays, chartDayWindow } from "./stay-chart";

/**
 * The nurse's medication chart for an inpatient stay. The doctor's stay medicines (MedicationRequest, status active) say what
 * and how often; this works out the doses DUE in a chart day (7 AM to 7 AM) and the nurse records each one as given or not given
 * (a MedicationAdministration). Medicines with no schedule ("until stopped" fluids, "only when needed") have no due doses: the
 * nurse records a dose when it is given.
 */

/** A medicine the doctor ordered for the stay, as the chart needs it. */
export interface MarOrder {
  id: string;
  /** The doctor's note item this order was written from (the identifier the HMS server puts on it); "" for an order from elsewhere. */
  key: string;
  name: string;
  /** "500 mg", "1 tablet"; "" when the order has none. */
  dose: string;
  /** The dose's number and unit, for the record of what was given (null / "" when the order has none). */
  doseValue: number | null;
  doseUnit: string;
  route: string;
  /** The doctor's wording of the dose and how often ("500 mg, 3 times a day, ..."). */
  directions: string;
  instruction: string;
  status: string;
  /** When the order starts (ISO) and ends (ISO, "" = until stopped). */
  start: string;
  end: string;
  /** Times per `period` `periodUnit` (d, h, wk, mo); 0 when the order has no schedule. */
  frequency: number;
  period: number;
  periodUnit: string;
  /** FHIR EventTiming codes (MORN, ACM, ...). */
  when: string[];
  asNeeded: boolean;
}

export type MarOutcome = "given" | "not-given";

/** What was recorded for one dose. */
export interface MarRecord {
  /** The MedicationAdministration's id. */
  id: string;
  requestId: string;
  /** The due time's key (see `slotKey`), or "" for a dose given outside the schedule. */
  slot: string;
  outcome: MarOutcome;
  /** When it was given, or when the nurse tried (ISO). */
  at: string;
  /** Why it was not given. */
  reason: string;
  remark: string;
  /** The infusion rate typed for a fluid ("100 ml/h"); "" when none. */
  rate: string;
  by: ReadingPerson | null;
  /** The records it points at: patient, stay, the doctor's order, the pharmacy's dispense. */
  references: string[];
}

/** One dose due. */
export interface MarSlot {
  /** `slotKey` of the due time. */
  key: string;
  /** The due time (ISO); for a part of the day only an anchor that keys the record. */
  due: string;
  /** When the dose is late (ISO): the end of its part of the day, or an hour after a fixed hour. */
  until: string;
  /** The part of the day the doctor named (morning...), or null for a fixed hour. */
  part: "morning" | "afternoon" | "evening" | "night" | null;
}

/** What the pharmacy did about a medicine (its MedicationDispense): without one, nobody knows the medicine reached the ward. */
export const DISPENSE_STATUSES = ["preparation", "on-hold", "declined", "completed"] as const;
export type DispenseStatus = (typeof DISPENSE_STATUSES)[number];
export interface MarDispense {
  /** The MedicationDispense's id. */
  id: string;
  /** preparation = prepared (waiting for payment or hand over), completed = handed over. */
  status: DispenseStatus;
  quantity: string;
  /** When it was handed over (ISO), "" until then. */
  handedOverAt: string;
  /** Why it is on hold or declined. */
  reason: string;
}

export interface MarChart {
  stayId: string;
  day: string;
  /** The time the chart was read (ms), so "overdue" agrees with what was just read. */
  now: number;
  locked: boolean;
  orders: { order: MarOrder; slots: MarSlot[] }[];
  records: MarRecord[];
  /** The pharmacy's answer for each medicine, by the MedicationRequest's id; a medicine with no entry has not been dispensed yet. */
  dispenses: Record<string, MarDispense>;
  /** The newest dose GIVEN of each medicine (any day), by the MedicationRequest's id; a medicine never given has no entry. */
  last: Record<string, MarRecord>;
}

// ───────────────────────── when is a dose due ─────────────────────────

/**
 * The doctor says WHEN in words ("morning", "before breakfast"), not at a clock time, so a dose is due in a PART OF THE DAY and the
 * nurse gives it anywhere in it (and records the real time). The part has an anchor time only to key the record (`slotKey`) and an
 * end after which the dose is overdue.
 */
export const PARTS = ["morning", "afternoon", "evening", "night"] as const;
export type PartOfDay = (typeof PARTS)[number];
/** The FHIR EventTiming codes of each part of the day (before, with or after a meal belong to the meal's part). */
const PART_OF_CODE: Record<string, PartOfDay> = {
  WAKE: "morning", MORN: "morning", ACM: "morning", CM: "morning", PCM: "morning", AC: "morning", C: "morning", PC: "morning",
  AFT: "afternoon", ACD: "afternoon", CD: "afternoon", PCD: "afternoon",
  EVE: "evening", ACV: "evening", CV: "evening", PCV: "evening",
  NIGHT: "night", HS: "night",
};
const PART_ANCHOR: Record<PartOfDay, string> = { morning: "08:00", afternoon: "14:00", evening: "18:00", night: "21:00" };
/** When each part ends (clinic time); the night ends at 06:00 the next morning. */
const PART_END: Record<PartOfDay, { time: string; nextDay: boolean }> = {
  morning: { time: "12:00", nextDay: false },
  afternoon: { time: "17:00", nextDay: false },
  evening: { time: "21:00", nextDay: false },
  night: { time: "06:00", nextDay: true },
};

/** How long after the due time a dose given at a fixed hour (every N hours) still counts as on time; later it is overdue. */
export const OVERDUE_AFTER_MINUTES = 60;

const pad = (value: number) => String(value).padStart(2, "0");
const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
/** The key of a due time: the clinic's date and time without separators ("202612310800"). */
export const slotKey = (instant: string): string => clinicClock.custom(instant, "yyyyMMddHHmm");

/** The doses of a daily order, in a day: the parts of the day the doctor named, else evenly spread over the day. */
function dailyDoses(order: MarOrder): { time: string; part: PartOfDay | null }[] {
  const named = PARTS.filter((part) => order.when.some((code) => PART_OF_CODE[code] === part));
  // "Morning" and "before breakfast" are one part, so one dose; never more doses than the frequency, the earliest parts first.
  if (named.length > 0) return named.slice(0, Math.max(1, order.frequency)).map((part) => ({ time: PART_ANCHOR[part], part }));
  const times = Math.max(1, order.frequency);
  if (times === 1) return [{ time: "08:00", part: null }];
  if (times === 2) return [{ time: "08:00", part: null }, { time: "20:00", part: null }];
  return Array.from({ length: times }, (_, index) => ({ time: hhmm(6 * 60 + Math.round((index * 24 * 60) / times)), part: null }));
}

const dayNumber = (date: string): number => {
  const [year, month, day] = date.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
};

/** Does a scheduled order have a dose on this calendar day (YYYY-MM-DD)? Every N days, every N weeks, every N months from its start. */
function givenOn(order: MarOrder, date: string): boolean {
  const startDate = order.start ? clinicClock.custom(order.start, "yyyy-MM-dd") : date;
  const days = dayNumber(date) - dayNumber(startDate);
  if (days < 0) return false;
  if (order.periodUnit === "wk") return days % (7 * Math.max(1, order.period)) === 0;
  if (order.periodUnit === "mo") return date.slice(8) === startDate.slice(8) && ((Number(date.slice(0, 4)) - Number(startDate.slice(0, 4))) * 12 + Number(date.slice(5, 7)) - Number(startDate.slice(5, 7))) % Math.max(1, order.period) === 0;
  return days % Math.max(1, order.period) === 0;
}

/** Does the medicine have fixed times? Not "only when needed", and not a fluid or order with no frequency. */
export const isScheduled = (order: MarOrder): boolean => !order.asNeeded && order.frequency > 0 && ["d", "h", "wk", "mo"].includes(order.periodUnit);

/** The doses due in a chart day, oldest first. A medicine with no schedule, or "only when needed", has none (and a scheduled one may have none on a given day). */
export function slotsOf(order: MarOrder, day: string): MarSlot[] {
  if (!isScheduled(order)) return [];
  const window = { from: Date.parse(chartDayWindow(day).from), to: Date.parse(chartDayWindow(day).to) };
  const start = order.start ? Date.parse(order.start) : Number.NEGATIVE_INFINITY;
  const end = order.end ? Date.parse(order.end) : Number.POSITIVE_INFINITY;
  const doses: { at: number; until: number; part: PartOfDay | null }[] = [];

  if (order.periodUnit === "h") {
    // Every period/frequency hours from the start: a fixed hour, so it is overdue an hour late.
    const step = (Math.max(1, order.period) / order.frequency) * 3_600_000;
    if (Number.isFinite(start) && step > 0) for (let at = start + Math.max(0, Math.ceil((window.from - start) / step)) * step; at < window.to; at += step) doses.push({ at, until: at + OVERDUE_AFTER_MINUTES * 60_000, part: null });
  } else {
    // The calendar day and the next: a night dose after midnight belongs to the chart day that ends at 7 AM.
    for (const date of [day, addChartDays(day, 1)]) {
      if (!givenOn(order, date)) continue;
      for (const dose of order.periodUnit === "d" ? dailyDoses(order) : [dailyDoses(order)[0]]) {
        const at = Date.parse(clinicLocalToInstant(`${date}T${dose.time}`));
        const until = dose.part ? Date.parse(clinicLocalToInstant(`${PART_END[dose.part].nextDay ? addChartDays(date, 1) : date}T${PART_END[dose.part].time}`)) : at + OVERDUE_AFTER_MINUTES * 60_000;
        doses.push({ at, until, part: dose.part });
      }
    }
  }
  return doses
    // Still open when the order starts (an order started at 9:30 can still give the morning dose), and not after it ends.
    .filter((dose) => dose.at >= window.from && dose.at < window.to && dose.until > start && dose.at < end)
    .sort((a, b) => a.at - b.at)
    .map((dose) => {
      const due = new Date(dose.at).toISOString();
      return { key: slotKey(due), due, until: new Date(dose.until).toISOString(), part: dose.part };
    });
}

/** The state of one due dose. */
export type SlotState = "given" | "not-given" | "due" | "overdue";

/** Overdue only once the part of the day (or the hour) is over. */
export function slotState(slot: MarSlot, record: MarRecord | undefined, now: number): SlotState {
  if (record) return record.outcome;
  return Date.parse(slot.until) < now ? "overdue" : "due";
}

// ───────────────────────── the nurse's answer ─────────────────────────

/** Why a dose was not given (the nurse picks one; "other" needs the remark). */
export const NOT_GIVEN_REASONS = ["refused", "nil-by-mouth", "vomiting", "not-available", "off-ward", "doctor-hold", "other"] as const;
export type NotGivenReason = (typeof NOT_GIVEN_REASONS)[number];
/** The English wording saved in the record. */
export const NOT_GIVEN_TEXT: Record<NotGivenReason, string> = {
  refused: "Patient refused",
  "nil-by-mouth": "Nil by mouth",
  vomiting: "Patient vomiting",
  "not-available": "Medicine not available",
  "off-ward": "Patient off the ward",
  "doctor-hold": "Held on the doctor's advice",
  other: "Other reason",
};

const id = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);

/**
 * Records a dose: given, or not given with a reason. `slot` is the due time's key, or empty for a dose outside the schedule
 * (as needed, or a medicine with no schedule). `givenAt` is the nurse's own time (empty = now), never in the future.
 */
export const RecordDoseSchema = z
  .object({
    stayId: id,
    requestId: id,
    slot: z.string().regex(/^(\d{12})?$/),
    outcome: z.enum(["given", "not-given"]),
    givenAt: z.string().max(40).refine((value) => value === "" || !Number.isNaN(Date.parse(value)), "validation.invalidType"),
    reason: z.string().refine((value) => value === "" || (NOT_GIVEN_REASONS as readonly string[]).includes(value), "validation.invalidType"),
    rate: z.string().trim().max(12).refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0), "validation.invalidType"),
    remark: z.string().trim().max(500),
  })
  .superRefine((value, context) => {
    if (value.outcome === "not-given" && value.reason === "") context.addIssue({ code: "custom", path: ["reason"], message: "validation.required" });
    if (value.outcome === "not-given" && value.reason === "other" && value.remark === "") context.addIssue({ code: "custom", path: ["remark"], message: "validation.required" });
  });
export type RecordDoseInput = z.infer<typeof RecordDoseSchema>;

/** Withdraws a recorded dose that was entered by mistake (kept on record as an error); the dose can then be recorded again. */
export const WithdrawDoseSchema = z.object({ stayId: id, administrationId: id });
export type WithdrawDoseInput = z.infer<typeof WithdrawDoseSchema>;

/** The reason a record shows (the English text saved) back to its key, to show it in the user's language; null for text this app did not write. */
export const reasonKeyOf = (reason: string): NotGivenReason | null => (NOT_GIVEN_REASONS.find((key) => NOT_GIVEN_TEXT[key] === reason) ?? null);
