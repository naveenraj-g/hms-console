import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { PractitionerRole, PractitionerRoleRow } from "../../../entities/practitioner-role";

const label = (concept?: CodeableConcept) => concept?.coding[0]?.display || concept?.coding[0]?.code || concept?.text || "";

/** A short name for messages: who and what ("Practitioner/12" if the name was not stored with the link). */
export const practitionerRoleLabel = (role: Pick<PractitionerRole, "practitioner" | "codes" | "id">) =>
  [role.practitioner.display || role.practitioner.reference, label(role.codes[0])].filter(Boolean).join(", ") || role.id;

/** A PractitionerRole as a table row: plain strings the UI can render directly. */
export function toPractitionerRoleRow(role: PractitionerRole): PractitionerRoleRow {
  return {
    id: role.id,
    practitioner: role.practitioner.display || role.practitioner.reference,
    organization: role.organization.display || role.organization.reference,
    role: label(role.codes[0]),
    specialty: label(role.specialties[0]),
    active: role.active,
    lastUpdated: role.lastUpdated ?? "",
  };
}
