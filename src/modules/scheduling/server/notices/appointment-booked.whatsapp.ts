import "server-only";
import { getTranslations } from "next-intl/server";
import { createDateTimeFormatter } from "@/modules/shared/entities/datetime";
import { defineTextTemplate, detailsText, type DetailRow } from "@/modules/shared/server/notices";
import type { AppointmentBookedParams } from "./appointment-booked.email";

/**
 * "Your visit is booked", as the plain text a WhatsApp message carries (no HTML, no subject line). It reuses the
 * email's wording (`messages/<locale>/modules/scheduling/notices/appointment-booked.json`, en, hi, ta), without the
 * "bring your reports" line, to keep it short. Same values as the email, so one set of params serves both channels.
 */
export const appointmentBookedWhatsapp = defineTextTemplate<AppointmentBookedParams>("appointment-booked-whatsapp", async (params, locale) => {
  const t = await getTranslations({ locale, namespace: "scheduling.notices.appointmentBooked" });
  const layout = await getTranslations({ locale, namespace: "notices.layout" });
  const clock = createDateTimeFormatter(locale);

  const rows: DetailRow[] = [
    { label: t("doctor"), value: params.doctorName },
    ...(params.serviceName ? [{ label: t("service"), value: params.serviceName }] : []),
    ...(params.place ? [{ label: t("place"), value: params.place }] : []),
    { label: t("date"), value: clock.longDate(params.when) },
    { label: t("time"), value: clock.time(params.when) },
  ];

  const clinic = layout("clinicName");
  const text = [t("greeting", { name: params.patientName }), "", t("intro"), "", detailsText(rows), "", t("help", { phone: layout("phone") }), "", t("closing"), clinic].join("\n");
  return { text };
});
