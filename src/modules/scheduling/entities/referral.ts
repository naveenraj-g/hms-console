import { z } from "zod";
import { compact } from "@/modules/shared/entities/fhir";
import type { DoctorOption } from "./appointment";

/** FHIR ids are letters, digits, "-" and "." (at most 64). */
const fhirId = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);

/**
 * Who sent the patient. The referring doctor is not a record of this system (the clinic only knows what is on the
 * letter), so these are plain texts. Only the name is required.
 */
export const ReferralSchema = z.object({
  referrerName: z.string().trim().min(1, "validation.required").max(120),
  specialty: z.string().trim().max(80),
  clinic: z.string().trim().max(120),
  reason: z.string().trim().max(300),
  /** DocumentReference ids of the referral letter (already saved by the upload). Checked on the server against the patient. */
  documentIds: z.array(fhirId).max(5),
});
export type TReferral = z.infer<typeof ReferralSchema>;

export const emptyReferral = (): TReferral => ({ referrerName: "", specialty: "", clinic: "", reason: "", documentIds: [] });

/** SNOMED 3457005 "Patient referral": what makes a ServiceRequest a referral (R4's `intent` has no such value). */
const REFERRAL_CATEGORY = { coding: [{ system: "http://snomed.info/sct", code: "3457005", display: "Patient referral" }], text: "Referral" };

/**
 * The referring doctor as the requester of the ServiceRequest. They have no record of their own, so they travel
 * INSIDE the request as contained resources (FHIR's way for something that exists only within another record):
 * a Practitioner (the name), and when known a PractitionerRole (specialty) and an Organization (clinic). The
 * requester points at the most complete one, and its display carries the same facts as one readable line.
 */
export function referrerParts(referral: Pick<TReferral, "referrerName" | "specialty" | "clinic">) {
  const name = referral.referrerName.trim();
  const display = [name, referral.specialty, referral.clinic].filter(Boolean).join(", ");
  const contained: Record<string, unknown>[] = [{ resourceType: "Practitioner", id: "referrer", name: [{ text: name }] }];
  if (referral.clinic) contained.push({ resourceType: "Organization", id: "referrer-clinic", name: referral.clinic });
  const hasRole = Boolean(referral.specialty || referral.clinic);
  if (hasRole) {
    contained.push(
      compact({
        resourceType: "PractitionerRole",
        id: "referrer-role",
        practitioner: { reference: "#referrer" },
        organization: referral.clinic ? { reference: "#referrer-clinic" } : undefined,
        specialty: referral.specialty ? [{ text: referral.specialty }] : [],
      }) as Record<string, unknown>,
    );
  }
  return { contained, requester: { reference: hasRole ? "#referrer-role" : "#referrer", display } };
}

/**
 * The FHIR ServiceRequest of a referral: a patient referral to the clinic's doctor (the performer), requested by the
 * outside doctor, with the letter's DocumentReferences as supporting information. The appointment points back to it
 * through `Appointment.basedOn`.
 */
export function referralResource(input: { doctor: DoctorOption; patientId: string; referral: TReferral; now: Date }): Record<string, unknown> {
  const { doctor, referral } = input;
  const { contained, requester } = referrerParts(referral);
  return compact({
    status: "active",
    intent: "order",
    category: [REFERRAL_CATEGORY],
    code: { text: doctor.specialtyName ? `Referral to ${doctor.specialtyName}` : "Referral for consultation" },
    subject: { reference: `Patient/${input.patientId}` },
    authoredOn: input.now.toISOString(),
    requester,
    performer: [{ reference: `PractitionerRole/${doctor.id}`, display: doctor.name }],
    reasonCode: referral.reason ? [{ text: referral.reason }] : [],
    supportingInfo: referral.documentIds.map((id) => ({ reference: `DocumentReference/${id}` })),
    contained,
  }) as Record<string, unknown>;
}
