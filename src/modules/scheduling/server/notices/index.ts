import "server-only";
import { createNoticeRegistry } from "@/modules/shared/server/notices";
import { appointmentBookedEmail } from "./appointment-booked.email";

/** Every notice this module can send. Add the next one here (the key must equal the template's id). */
export const schedulingNotices = createNoticeRegistry({
  "appointment-booked": appointmentBookedEmail,
});

export type { AppointmentBookedParams } from "./appointment-booked.email";
