import { ageInYears } from "@/modules/shared/entities/datetime";
import { asList, asRecord, asText, conceptText, humanName, keyOf, patientIdentifier, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import { NURSE_VISIT_STATUSES, type NurseVisit, type NurseVisitStatus } from "../../../entities/visit";
import type { AppointmentNode, AppointmentPage } from "./visit.documents";

const isStatus = (value: string): value is NurseVisitStatus => (NURSE_VISIT_STATUSES as readonly string[]).includes(value);

const referenceOf = (node: AppointmentNode, type: "Patient" | "Practitioner"): string =>
  asList(node.participant)
    .map((item) => asText(asRecord(asRecord(item).actor).reference))
    .find((value) => value.startsWith(`${type}/`)) ?? "";

function toVisit(node: AppointmentNode, included: Map<string, Raw>, now: Date): NurseVisit | null {
  const start = node.start ?? node.created;
  const patientReference = referenceOf(node, "Patient");
  if (!isStatus(node.status) || !start || !patientReference) return null;
  const patient = included.get(patientReference) ?? {};
  const doctor = included.get(referenceOf(node, "Practitioner")) ?? {};
  const age = ageInYears(asText(patient.birthDate), now);
  const id = patientReference.split("/")[1] ?? patientReference;
  return {
    id: node.id,
    status: node.status,
    start,
    reason: conceptText(node.reasonCode?.[0]),
    doctor: humanName(doctor.name),
    patient: { id, name: humanName(patient.name) || id, identifier: patientIdentifier(patient), gender: asText(patient.gender), ...(age === null ? {} : { age }) },
  };
}

export function toVisits(page: AppointmentPage, now: Date): NurseVisit[] {
  const included = new Map(asList(page.included).map((item) => [keyOf(asRecord(item)), asRecord(item)]));
  return page.appointments.flatMap((node) => {
    const visit = toVisit(node, included, now);
    return visit ? [visit] : [];
  });
}
