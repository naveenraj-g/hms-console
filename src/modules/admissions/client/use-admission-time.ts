"use client";

import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";

/** Admission times in the reader's language and time zone, and the length of a stay. */
export function useAdmissionTime() {
  const clock = useDateTime();
  const t = useTranslations("admissions.board");
  return {
    dateTime: (instant: string) => clock.dateTime(instant),
    /** "Day 1" is the day of admission, counted in 24 hour steps. */
    stay: (since: string, now: string) => t("day", { day: Math.max(0, Math.floor((Date.parse(now) - Date.parse(since)) / 86_400_000)) + 1 }),
  };
}
