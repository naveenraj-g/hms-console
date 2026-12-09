"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CLINIC_TIME_ZONE } from "@/modules/shared/entities/clinic-time";

/** Admission times in the reader's language and the clinic's time zone, and the length of a stay. */
export function useAdmissionTime() {
  const format = useFormatter();
  const t = useTranslations("admissions.board");
  return {
    dateTime: (instant: string) => format.dateTime(new Date(instant), { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: CLINIC_TIME_ZONE }),
    /** "Day 1" is the day of admission, counted in 24 hour steps. */
    stay: (since: string, now: string) => t("day", { day: Math.max(0, Math.floor((Date.parse(now) - Date.parse(since)) / 86_400_000)) + 1 }),
  };
}
