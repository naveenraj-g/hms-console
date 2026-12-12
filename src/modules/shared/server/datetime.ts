import { getLocale } from "next-intl/server";
import { DEFAULT_DATE_TIME_PREFERENCES, createDateTimeFormatter } from "../entities/datetime";

/** The server-side twin of `useDateTime()`. The user's saved preferences will be read here once they exist. */
export async function getDateTime() {
  return createDateTimeFormatter(await getLocale(), DEFAULT_DATE_TIME_PREFERENCES);
}
