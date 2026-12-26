import type { Locale } from "next-intl";
import { unstable_rethrow } from "next/navigation";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { logger } from "@/modules/shared/server/logging";
import { DEFAULT_NOTICE_LOCALE, emailNotice, whatsappNotice, type EmailTemplate, type NoticeRegistry, type TextTemplate } from "@/modules/shared/server/notices";
import type { Appointment } from "../../../entities/booking/fhir";
import type { NoticesService, PatientContactService } from "../../domain/notices.service";
import type { AppointmentBookedParams } from "../../notices";

/** The templates this use case needs: the module's registry satisfies it. */
export type AppointmentNotices = NoticeRegistry<{
  "appointment-booked": EmailTemplate<AppointmentBookedParams>;
  "appointment-booked-whatsapp": TextTemplate<AppointmentBookedParams>;
}>;

export type NoticeChannel = "email" | "whatsapp";

/** The channels a notice was saved for (empty when the patient has no address or number, or nothing could be saved). */
export interface NotifyOutcome {
  sent: NoticeChannel[];
}

/** A number WhatsApp can use looks like at least ten digits once spaces, dashes and brackets are ignored. */
const hasWhatsappNumber = (phone?: string) => (phone ?? "").replace(/\D/g, "").length >= 10;

/**
 * After a booking: tell the patient. One Communication per channel the patient can be reached on: an email when the record
 * has an email address, a WhatsApp message when it has a mobile number (both when it has both, each saved and tracked on
 * its own). A channel the patient has no address for gets nothing, no placeholder; a patient with neither gets nothing.
 * Each Communication is saved as `preparation`: the sending pipeline picks it up, reads the address from the Patient and sends.
 *
 * This NEVER makes the booking fail. The appointment is already saved; a notice that cannot be written is logged (ids
 * only), and it does not stop the other channel.
 */
export const notifyAppointmentBookedUseCase =
  (contacts: PatientContactService, notices: NoticesService, templates: AppointmentNotices) =>
  async (actor: Actor, input: { appointment: Appointment; patientId: string; locale?: Locale }): Promise<NotifyOutcome> => {
    const { appointment, patientId, locale = DEFAULT_NOTICE_LOCALE } = input;
    const sent: NoticeChannel[] = [];
    try {
      const contact = await contacts.get(actor, patientId);
      const email = Boolean(contact?.email);
      const whatsapp = hasWhatsappNumber(contact?.phone);
      if (!contact || (!email && !whatsapp)) return { sent };

      const doctor = appointment.participant.find((p) => p.actor.reference.startsWith("Practitioner/"));
      const place = appointment.participant.find((p) => p.actor.reference.startsWith("Location/"));
      const service = appointment.participant.find((p) => p.actor.reference.startsWith("HealthcareService/"));
      const params: AppointmentBookedParams = {
        patientName: contact.name,
        doctorName: doctor?.actor.display ?? "",
        serviceName: service?.actor.display,
        place: place?.actor.display,
        when: new Date(appointment.start),
      };
      const about = { patientId, templateId: "appointment-booked", aboutType: "Appointment", aboutId: appointment.id };

      const save = async (channel: NoticeChannel, build: () => Promise<Record<string, unknown>>) => {
        try {
          await notices.create(actor, await build());
          sent.push(channel);
        } catch (error) {
          unstable_rethrow(error);
          logger.warn("Appointment notice was not saved", { appointmentId: appointment.id, patientId, channel, reference: actor.requestId });
        }
      };

      if (email) await save("email", async () => emailNotice({ ...about, message: await templates.render("appointment-booked", params, locale) }));
      if (whatsapp) await save("whatsapp", async () => whatsappNotice({ ...about, message: await templates.render("appointment-booked-whatsapp", params, locale) }));
    } catch (error) {
      unstable_rethrow(error);
      logger.warn("Appointment notice was not saved", { appointmentId: appointment.id, patientId, reference: actor.requestId });
    }
    return { sent };
  };

export type NotifyAppointmentBooked = ReturnType<typeof notifyAppointmentBookedUseCase>;
