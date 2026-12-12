"use client";

import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { clinicInstant } from "../../entities/booking/directory";

/** The appointment screens' dates, from a clinic calendar date ("2026-12-12") and time ("15:45"), through `useDateTime`. */
export function useClinicFormat() {
  const clock = useDateTime();
  const noon = (date: string) => clinicInstant(date, "12:00");
  return {
    weekday: (date: string) => clock.weekday(noon(date)),
    dayNumber: (date: string) => clock.dayNumber(noon(date)),
    month: (date: string) => clock.month(noon(date)),
    shortDate: (date: string) => clock.shortDate(noon(date)),
    longDate: (date: string) => clock.longDate(noon(date)),
    time: (date: string, time: string) => clock.time(clinicInstant(date, time)),
  };
}
