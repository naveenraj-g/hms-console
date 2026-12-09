import type { HumanName } from "@/modules/shared/entities/fhir";
import { ageInYears, type Patient, type PatientRow } from "../../../entities/patient";

/** A person's name as one line: the full text if given, else prefix, given names and family name. */
const humanNameLabel = (name?: HumanName) => (name ? name.text || [name.prefix, name.given, name.family].filter(Boolean).join(" ").trim() : "");

/** A short name for messages: the first name that says something, or the id when there is none. */
export const patientLabel = (patient: Pick<Patient, "names" | "id">) => humanNameLabel(patient.names.find((name) => humanNameLabel(name))) || patient.id;

/** A Patient as a table row: plain strings the UI can render directly. */
export function toPatientRow(patient: Patient): PatientRow {
  const identifier = patient.identifiers.find((item) => item.value);
  return {
    id: patient.id,
    name: patientLabel(patient),
    gender: patient.gender,
    birthDate: patient.birthDate,
    age: String(ageInYears(patient.birthDate, new Date()) ?? ""),
    identifier: identifier?.value ?? "",
    phone: patient.telecoms.find((point) => point.system === "phone")?.value ?? "",
    active: patient.active,
    deceased: patient.deceased,
    lastUpdated: patient.lastUpdated ?? "",
  };
}
