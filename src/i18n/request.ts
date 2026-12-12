import * as rootParams from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { CLINIC_TIME_ZONE } from "@/modules/shared/entities/clinic-time";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale }) => {
  if (!locale) {
    const paramValue = await rootParams.locale();
    if (hasLocale(routing.locales, paramValue)) {
      locale = paramValue;
    } else {
      notFound();
    }
  }

  return {
    locale,
    // One time zone (the clinic's, IST) for the server and the browser, so next-intl dates cannot differ between them; app dates go through useDateTime().
    timeZone: CLINIC_TIME_ZONE,
    // messages/<locale>/index.ts merges the per-area and per-module JSON files.
    messages: (await import(`../../messages/${locale}`)).default,
  };
});
