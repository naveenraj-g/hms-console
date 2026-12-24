import type { Locale } from "next-intl";
import { unstable_rethrow } from "next/navigation";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { logger } from "@/modules/shared/server/logging";
import { DEFAULT_NOTICE_LOCALE, emailNotice, type RenderedEmail } from "@/modules/shared/server/notices";
import type { Appointment } from "../../../entities/booking/fhir";
import type { NoticesService, PatientContactService } from "../../domain/notices.service";
import type { AppointmentBookedParams } from "../../notices";

/** The templates this use case needs: the module's registry satisfies it. */
export interface AppointmentNotices {
  render(id: "appointment-booked", params: AppointmentBookedParams, locale?: Locale): Promise<RenderedEmail>;
}

export type NotifyOutcome = { sent: "none" } | { sent: "email"; noticeId: string };

/**
 * After a booking: tell the patient. One Communication per channel the patient can be reached on (email now,
 * WhatsApp when its template is agreed); a channel the patient has no address for gets nothing, no placeholder.
 * The Communication is saved as `preparation`: the sending pipeline picks it up, reads the address from the
 * Patient and sends.
 *
 * This NEVER makes the booking fail. The appointment is already saved; a notice that cannot be written is
 * logged (ids only) and the answer says nothing was sent.
 */
export const notifyAppointmentBookedUseCase =
  (contacts: PatientContactService, notices: NoticesService, templates: AppointmentNotices) =>
  async (actor: Actor, input: { appointment: Appointment; patientId: string; locale?: Locale }): Promise<NotifyOutcome> => {
    const { appointment, patientId, locale = DEFAULT_NOTICE_LOCALE } = input;
    try {
      const contact = await contacts.get(actor, patientId);
      if (!contact?.email) return { sent: "none" };

      const doctor = appointment.participant.find((p) => p.actor.reference.startsWith("Practitioner/"));
      const place = appointment.participant.find((p) => p.actor.reference.startsWith("Location/"));
      const service = appointment.participant.find((p) => p.actor.reference.startsWith("HealthcareService/"));

      const message = await templates.render(
        "appointment-booked",
        {
          patientName: contact.name,
          doctorName: doctor?.actor.display ?? "",
          serviceName: service?.actor.display,
          place: place?.actor.display,
          when: new Date(appointment.start),
        },
        locale,
      );
      const saved = await notices.create(actor, emailNotice({ patientId, templateId: "appointment-booked", aboutType: "Appointment", aboutId: appointment.id, message }));
      return { sent: "email", noticeId: saved.id };
    } catch (error) {
      unstable_rethrow(error);
      logger.warn("Appointment notice was not saved", { appointmentId: appointment.id, patientId, reference: actor.requestId });
      return { sent: "none" };
    }
  };

export type NotifyAppointmentBooked = ReturnType<typeof notifyAppointmentBookedUseCase>;
