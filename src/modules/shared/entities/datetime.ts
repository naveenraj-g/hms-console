import { format } from "date-fns";
import { TZDate, tz } from "@date-fns/tz";
import { enIN } from "date-fns/locale/en-IN";
import { hi } from "date-fns/locale/hi";
import { ta } from "date-fns/locale/ta";
import type { Locale } from "date-fns";
import { CLINIC_TIME_ZONE } from "./clinic-time";

/**
 * The one place that turns a moment in time into text. The back end keeps instants in UTC; screens show them in the
 * user's time zone (the clinic's, Asia/Kolkata, until users can choose their own) in the user's date and time style.
 * Never format a date anywhere else: use `useDateTime()` in client components and `getDateTime()` on the server, which
 * hand `createDateTimeFormatter` the reader's language and preferences.
 *
 * Built on date-fns (patterns, language) and @date-fns/tz (time zones), so it runs the same on server and browser.
 */

export const DATE_PATTERNS = ["d MMM yyyy", "dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"] as const;
export const TIME_PATTERNS = { "12h": "h:mm a", "24h": "HH:mm" } as const;

export type DatePattern = (typeof DATE_PATTERNS)[number];
export type TimeFormat = keyof typeof TIME_PATTERNS;

/** What a user may choose later (a preferences screen only has to save these three values). */
export interface DateTimePreferences {
  /** An IANA time zone name. */
  timeZone: string;
  dateFormat: DatePattern;
  timeFormat: TimeFormat;
}

export const DEFAULT_DATE_TIME_PREFERENCES: DateTimePreferences = {
  timeZone: CLINIC_TIME_ZONE,
  dateFormat: "d MMM yyyy",
  timeFormat: "12h",
};

const LOCALES: Record<string, Locale> = { en: enIN, hi, ta };

/** Shown when there is no value or it is not a date. */
export const NO_DATE = "—";

export type DateInput = Date | string | number | null | undefined;

/** A date and time with no zone or offset ("2026-12-12T15:45"): the wall clock of the reader's own zone. */
const WALL_CLOCK = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/;

function toDate(value: DateInput, timeZone: string): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const wall = typeof value === "string" ? WALL_CLOCK.exec(value) : null;
  if (wall) {
    const [, year, month, day, hours, minutes, seconds] = wall.map(Number);
    return new Date(new TZDate(year, month - 1, day, hours, minutes, seconds || 0, 0, timeZone).getTime());
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * A formatter for one reader. Every method takes an instant (an ISO string with an offset or `Z`, a `Date` or
 * milliseconds) and returns text in the reader's time zone, or "—" when there is nothing to show.
 */
export function createDateTimeFormatter(locale: string, preferences: DateTimePreferences = DEFAULT_DATE_TIME_PREFERENCES) {
  const language = LOCALES[locale] ?? enIN;
  const datePattern = preferences.dateFormat;
  const timePattern = TIME_PATTERNS[preferences.timeFormat];
  const inZone = tz(preferences.timeZone);

  /** Any date-fns pattern, for the few layouts below do not cover. */
  const custom = (value: DateInput, pattern: string) => {
    const date = toDate(value, preferences.timeZone);
    return date ? format(date, pattern, { in: inZone, locale: language }) : NO_DATE;
  };

  return {
    /** "12 Dec 2026" (the date style the user chose). */
    date: (value: DateInput) => custom(value, datePattern),
    /** "3:45 pm" or "15:45". */
    time: (value: DateInput) => custom(value, timePattern),
    /** "12 Dec 2026, 3:45 pm". */
    dateTime: (value: DateInput) => custom(value, `${datePattern}, ${timePattern}`),
    /** "12 Dec, 3:45 pm": the year left out, for recent events in a list. */
    shortDateTime: (value: DateInput) => custom(value, `d MMM, ${timePattern}`),
    /** "Sat, 12 Dec". */
    shortDate: (value: DateInput) => custom(value, "EEE, d MMM"),
    /** "Saturday, 12 December 2026". */
    longDate: (value: DateInput) => custom(value, "EEEE, d MMMM yyyy"),
    weekday: (value: DateInput) => custom(value, "EEE"),
    dayNumber: (value: DateInput) => custom(value, "d"),
    month: (value: DateInput) => custom(value, "MMM"),
    /** The calendar day "2026-12-12" in the reader's time zone (for comparing days and for query values). */
    day: (value: DateInput) => custom(value, "yyyy-MM-dd"),
    /** The calendar year in the reader's time zone. */
    year: (value: DateInput) => Number(custom(value, "yyyy")),
    custom,
    /**
     * A date with no time and no zone, such as a birth date: "1966-05-04", "1966-05" or "1966". It is shown as written,
     * never moved by the time zone, and a partial date stays partial.
     */
    dateOnly: (value: string | null | undefined) => {
      const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(value ?? "");
      if (!match) return NO_DATE;
      const [, year, month, day] = match;
      if (!month) return year;
      const calendar = new Date(Number(year), Number(month) - 1, Number(day ?? 1));
      return format(calendar, day ? datePattern : "MMM yyyy", { locale: language });
    },
  };
}

export type DateTimeFormatter = ReturnType<typeof createDateTimeFormatter>;

/**
 * The clinic's own calendar (English digits, clinic time zone, never a user's choice) for business rules such as "which
 * day is this appointment on" or "how old is the patient today". Not for display: screens use `useDateTime()`.
 */
export const clinicClock = createDateTimeFormatter("en", { ...DEFAULT_DATE_TIME_PREFERENCES, timeZone: CLINIC_TIME_ZONE });

/** The text of a date-time input ("2026-12-12T15:45", no zone) to the UTC instant it means on the clinic's clock (IST). */
export function clinicLocalToInstant(value: string): string {
  const [date = "", time = "00:00"] = value.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(new TZDate(year, month - 1, day, hours, minutes, 0, 0, CLINIC_TIME_ZONE).getTime()).toISOString();
}

/**
 * The patient's age in whole years at `now` (clinic time), worked out from a FHIR birth date, which may be only a year
 * ("1966": the year alone is known, so the age is the difference of years) or a year and month. Null when there is none.
 */
export function ageInYears(birthDate: string, now: Date): number | null {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(birthDate);
  if (!match) return null;
  const [year, month, day] = clinicClock.custom(now, "yyyy-M-d").split("-").map(Number);
  let age = year - Number(match[1]);
  if (match[2] && (month < Number(match[2]) || (match[3] && month === Number(match[2]) && day < Number(match[3])))) age -= 1;
  return age >= 0 ? age : null;
}
