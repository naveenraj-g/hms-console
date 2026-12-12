"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { DEFAULT_DATE_TIME_PREFERENCES, createDateTimeFormatter, type DateTimePreferences } from "../../entities/datetime";

const PreferencesContext = createContext<DateTimePreferences>(DEFAULT_DATE_TIME_PREFERENCES);

/** Wrap the app with the signed-in user's saved choices once users can set them; without it the defaults (IST) apply. */
export function DateTimePreferencesProvider({ preferences, children }: { preferences: DateTimePreferences; children: ReactNode }) {
  return <PreferencesContext value={preferences}>{children}</PreferencesContext>;
}

/** Dates and times for the current reader: their language, time zone and date style. See `entities/datetime.ts`. */
export function useDateTime() {
  const locale = useLocale();
  const preferences = useContext(PreferencesContext);
  return useMemo(() => createDateTimeFormatter(locale, preferences), [locale, preferences]);
}
