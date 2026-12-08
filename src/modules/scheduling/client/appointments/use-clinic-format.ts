"use client";

import { useFormatter, type DateTimeFormatOptions } from "next-intl";
import { CLINIC_TIME_ZONE, clinicInstant } from "../../entities/booking/directory";

/** Dates and times in the reader's language and the clinic's time zone (the same on server and browser). */
export function useClinicFormat() {
  const format = useFormatter();
  const dateTime = (date: string, time: string, options: DateTimeFormatOptions) =>
    format.dateTime(new Date(clinicInstant(date, time)), { ...options, timeZone: CLINIC_TIME_ZONE });
  return {
    weekday: (date: string) => dateTime(date, "12:00", { weekday: "short" }),
    dayNumber: (date: string) => dateTime(date, "12:00", { day: "numeric" }),
    month: (date: string) => dateTime(date, "12:00", { month: "short" }),
    shortDate: (date: string) => dateTime(date, "12:00", { weekday: "short", day: "numeric", month: "short" }),
    longDate: (date: string) => dateTime(date, "12:00", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    time: (date: string, time: string) => dateTime(date, time, { hour: "numeric", minute: "2-digit" }),
  };
}
