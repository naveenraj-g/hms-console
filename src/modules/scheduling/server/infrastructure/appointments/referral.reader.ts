import type { ReferralDetail, ReferralLetter } from "../../../entities/appointment-detail";
import { asList, asRecord, asText, conceptText, humanName, type Raw } from "../fhir-json";

/** The resource a contained reference ("#id") points to. */
function containedOf(request: Raw, type: string, reference?: string): Raw | undefined {
  const all = asList(request.contained).map(asRecord).filter((item) => asText(item.resourceType) === type);
  const id = reference?.startsWith("#") ? reference.slice(1) : undefined;
  return (id ? all.find((item) => asText(item.id) === id) : undefined) ?? all[0];
}

/**
 * The referring doctor's name: the contained Practitioner (the referring doctor is kept inside the ServiceRequest,
 * because they have no record of their own), else the requester's display text.
 */
export function referrerName(request: Raw): string {
  const practitioner = containedOf(request, "Practitioner");
  return humanName(practitioner?.name) || asText(asRecord(request.requester).display).split(",")[0]?.trim() || "";
}

/** DocumentReference ids the referral lists as supporting information (the referral letters). */
export function documentIdsOf(request: Raw): string[] {
  return asList(request.supportingInfo)
    .map((item) => asText(asRecord(item).reference))
    .filter((reference) => reference.startsWith("DocumentReference/"))
    .map((reference) => reference.slice("DocumentReference/".length));
}

/** The letters as shown in the quick view: a name and a type. */
export function toLetters(documents: Raw[]): ReferralLetter[] {
  return documents.map((document) => {
    const attachment = asRecord(asRecord(asList(document.content)[0]).attachment);
    return { id: asText(document.id), title: asText(attachment.title) || conceptText(document.type) || asText(document.id), contentType: asText(attachment.contentType) };
  });
}

/** The referral as the details tab shows it. */
export function readReferral(request: Raw, letters: ReferralLetter[]): ReferralDetail {
  const role = containedOf(request, "PractitionerRole", asText(asRecord(request.requester).reference));
  const clinic = containedOf(request, "Organization");
  return {
    id: asText(request.id),
    referrerName: referrerName(request),
    specialty: role ? conceptText(asList(role.specialty)[0]) : "",
    clinic: asText(clinic?.name),
    reason: conceptText(asList(request.reasonCode)[0]),
    authoredOn: asText(request.authoredOn),
    letters,
  };
}
