import { compact } from "@/modules/shared/entities/fhir/compact";
import type { RenderedEmail, RenderedText } from "./template";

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
 *
 * WhatsApp follows the same pattern with `whatsappNotice` below.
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

export interface WhatsappNoticeInput {
  patientId: string;
  templateId: string;
  aboutType: string;
  aboutId: string;
  message: RenderedText;
}

/**
 * The Communication that stands for one WhatsApp message waiting to be sent, same outbox idea as the email one:
 *  - `medium.text` is "WhatsApp" with NO coding: WhatsApp has no standard v3 code, and a made-up code system makes the
 *    FHIR server ask an outside terminology service and time the save out. The pipeline reads the text;
 *  - `payload[0].contentString` is the message as plain text (WhatsApp does not show HTML), already in the patient's
 *    language and with their name in it;
 *  - the number is NOT stored here: the pipeline reads it from the recipient Patient's `telecom` (`system=phone`, a
 *    mobile first), so a corrected number is used and no health data is copied;
 *  - `identifier` is `<template>|<Type>/<id>|whatsapp`: the email's twin, so each channel is tracked on its own.
 */
export function whatsappNotice(input: WhatsappNoticeInput): Record<string, unknown> {
  const { patientId, templateId, aboutType, aboutId, message } = input;
  return compact({
    resourceType: "Communication",
    identifier: [{ system: NOTICE_IDENTIFIER_SYSTEM, value: `${templateId}|${aboutType}/${aboutId}|whatsapp` }],
    status: "preparation",
    medium: [{ text: "WhatsApp" }],
    subject: { reference: `Patient/${patientId}` },
    recipient: [{ reference: `Patient/${patientId}` }],
    about: [{ reference: `${aboutType}/${aboutId}` }],
    payload: [{ contentString: message.text }],
  }) as Record<string, unknown>;
}
