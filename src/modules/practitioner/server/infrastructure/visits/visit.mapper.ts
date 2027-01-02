import { ageInYears } from "@/modules/shared/entities/datetime";
import { asList, asRecord, asText, conceptText, humanName, keyOf, patientIdentifier, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import { emptyChart, type ChartPatient, type Visit, type VisitStatus } from "../../../entities/chart";
import type { AppointmentNode, AppointmentPage } from "./visit.documents";

/** Appointment statuses a doctor sees, as the visit's status. Cancelled, no-show and the rest are not listed. */
export const VISIT_STATUS_OF: Record<string, VisitStatus> = { booked: "planned", arrived: "arrived", fulfilled: "finished" };

const GENDERS = ["male", "female", "other"] as const;

function toPatient(reference: string, resource: Raw, now: Date): ChartPatient {
  const gender = GENDERS.find((value) => value === asText(resource.gender)) ?? "unknown";
  const age = ageInYears(asText(resource.birthDate), now);
  const id = reference.split("/")[1] ?? reference;
  // No `allergies`: they are not read yet, which is different from the patient having none.
  const identifier = patientIdentifier(resource);
  const phones = asList(resource.telecom).map(asRecord).filter((item) => asText(item.system) === "phone" && asText(item.value));
  const phone = asText((phones.find((item) => asText(item.use) === "mobile") ?? phones[0])?.value);
  return { id, name: humanName(resource.name) || id, ...(identifier ? { identifier } : {}), gender, ...(age === null ? {} : { age }), ...(phone ? { phone } : {}) };
}

function toVisit(node: AppointmentNode, patients: Map<string, Raw>, now: Date): Visit | null {
  const status = VISIT_STATUS_OF[node.status];
  const start = node.start ?? node.created;
  const reference = asList(node.participant)
    .map((item) => asText(asRecord(asRecord(item).actor).reference))
    .find((value) => value.startsWith("Patient/"));
  if (!status || !start || !reference) return null;
  return {
    id: node.id,
    kind: "outpatient",
    patient: toPatient(reference, patients.get(reference) ?? {}, now),
    start,
    reason: conceptText(node.reasonCode?.[0]),
    chart: emptyChart(status),
  };
}

export function toVisits(page: AppointmentPage, now: Date): Visit[] {
  const patients = new Map(asList(page.included).map((item) => [keyOf(asRecord(item)), asRecord(item)]));
  return page.appointments.flatMap((node) => {
    const visit = toVisit(node, patients, now);
    return visit ? [visit] : [];
  });
}
