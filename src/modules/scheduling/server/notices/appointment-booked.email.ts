import "server-only";
import { getTranslations } from "next-intl/server";
import { createDateTimeFormatter } from "@/modules/shared/entities/datetime";
import { defineEmailTemplate, detailsTable, detailsText, emailDocument, html, paragraph, type DetailRow } from "@/modules/shared/server/notices";

/** The values this email needs. Everything else (clinic name, address, phone) comes from the shared frame. */
export interface AppointmentBookedParams {
  patientName: string;
  doctorName: string;
  /** The service or specialty the visit is for; left out when unknown. */
  serviceName?: string;
  /** Where in the clinic; left out when unknown. */
  place?: string;
  /** The moment of the visit (an instant; shown in the clinic's time zone). */
  when: Date;
}

/**
 * "Your visit is booked." The wording is in `messages/<locale>/modules/scheduling/notices/appointment-booked.json`
 * (en, hi, ta); the layout is the shared email frame. Add a value here only if the wording needs it.
 */
export const appointmentBookedEmail = defineEmailTemplate<AppointmentBookedParams>("appointment-booked", async (params, locale) => {
  const t = await getTranslations({ locale, namespace: "scheduling.notices.appointmentBooked" });
  const layout = await getTranslations({ locale, namespace: "notices.layout" });
  const clock = createDateTimeFormatter(locale);

  const date = clock.longDate(params.when);
  const time = clock.time(params.when);
  const clinic = layout("clinicName");
  const phone = layout("phone");

  const rows: DetailRow[] = [
    { label: t("doctor"), value: params.doctorName },
    ...(params.serviceName ? [{ label: t("service"), value: params.serviceName }] : []),
    ...(params.place ? [{ label: t("place"), value: params.place }] : []),
    { label: t("date"), value: date },
    { label: t("time"), value: time },
  ];

  const greeting = t("greeting", { name: params.patientName });
  const lines = [t("intro"), t("bring"), t("help", { phone })];

  const bodyHtml = [
    html`<h1 style="margin:0 0 16px;color:#1f2933;font-size:20px;line-height:1.3;">${greeting}</h1>`,
    paragraph(lines[0]),
    detailsTable(rows),
    paragraph(lines[1]),
    paragraph(lines[2]),
    html`<p style="margin:0;color:#1f2933;font-size:15px;line-height:1.6;">${t("closing")}<br>${clinic}</p>`,
  ].join("");

  const bodyText = [greeting, "", lines[0], "", detailsText(rows), "", lines[1], lines[2], "", t("closing"), clinic].join("\n");

  const { html: document, text } = await emailDocument({
    locale,
    preheader: t("preheader", { doctor: params.doctorName, date, time }),
    bodyHtml,
    bodyText,
  });

  return { subject: t("subject", { clinic }), html: document, text };
});
