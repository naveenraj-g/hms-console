import { compact } from "@/modules/shared/entities/fhir/compact";
import type { RenderedEmail } from "./template";

/**
 * The Communication that stands for one email waiting to be sent. FHIR R4 has no "outbox", so the record IS the
 * outbox: status `preparation` until the sending pipeline picks it up (then in-progress, completed or not-done).
 *
 * Conventions the pipeline reads (keep them in step with `docs/notices`):
 *  - one Communication per channel, so each channel's delivery is tracked on its own;
 *  - `medium` is the standard v3 ParticipationMode code EMAILWRIT for email (a made-up code system would send the
 *    FHIR server to an outside terminology service and time the save out);
 *  - `payload[0].contentString` is the HTML message, `payload[1].contentString` its plain-text twin;
 *  - `topic.text` is the email's subject line;
 *  - the address is NOT stored here: the pipeline reads it from the recipient Patient's `telecom`.
 */
export const NOTICE_IDENTIFIER_SYSTEM = "urn:hms:notice";
const PARTICIPATION_MODE = "http://terminology.hl7.org/CodeSystem/v3-ParticipationMode";

export interface EmailNoticeInput {
  patientId: string;
  /** What this notice is about: `appointment-booked`, a lab report ... */
  templateId: string;
  /** The record it is about (an Appointment id), used for the reference and the identifier. */
  aboutType: string;
  aboutId: string;
  message: RenderedEmail;
}

export function emailNotice(input: EmailNoticeInput): Record<string, unknown> {
  const { patientId, templateId, aboutType, aboutId, message } = input;
  return compact({
    resourceType: "Communication",
    identifier: [{ system: NOTICE_IDENTIFIER_SYSTEM, value: `${templateId}|${aboutType}/${aboutId}|email` }],
    status: "preparation",
    medium: [{ coding: [{ system: PARTICIPATION_MODE, code: "EMAILWRIT", display: "email" }], text: "Email" }],
    subject: { reference: `Patient/${patientId}` },
    recipient: [{ reference: `Patient/${patientId}` }],
    about: [{ reference: `${aboutType}/${aboutId}` }],
    topic: { text: message.subject },
    payload: [{ contentString: message.html }, { contentString: message.text }],
  }) as Record<string, unknown>;
}
