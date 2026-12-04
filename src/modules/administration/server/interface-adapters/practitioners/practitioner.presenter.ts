import type { HumanName } from "@/modules/shared/entities/fhir";
import type { Practitioner, PractitionerRow } from "../../../entities/practitioner";

/** A person's name as one line: the full text if given, else prefix, given names and family name. */
export const humanNameLabel = (name?: HumanName) =>
  name ? name.text || [name.prefix, name.given, name.family].filter(Boolean).join(" ").trim() : "";

/** A short name for messages: the first name, or the id when there is none. */
export const practitionerLabel = (practitioner: Pick<Practitioner, "names" | "id">) =>
  humanNameLabel(practitioner.names.find((name) => humanNameLabel(name))) || practitioner.id;

/** A Practitioner as a table row: plain strings the UI can render directly. */
export function toPractitionerRow(practitioner: Practitioner): PractitionerRow {
  const telecoms = practitioner.telecoms;
  return {
    id: practitioner.id,
    name: practitionerLabel(practitioner),
    gender: practitioner.gender,
    phone: telecoms.find((point) => point.system === "phone")?.value ?? "",
    email: telecoms.find((point) => point.system === "email")?.value ?? "",
    active: practitioner.active,
    lastUpdated: practitioner.lastUpdated ?? "",
  };
}
