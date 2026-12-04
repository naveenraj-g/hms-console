import type { HealthcareService, HealthcareServiceRow } from "../../../entities/healthcare-service";
import type { CodeableConcept } from "@/modules/shared/entities/fhir";

const label = (concept?: CodeableConcept) => concept?.coding[0]?.display || concept?.coding[0]?.code || concept?.text || "";

/** A HealthcareService as a table row: plain strings the UI can render directly. */
export function toHealthcareServiceRow(service: HealthcareService): HealthcareServiceRow {
  return {
    id: service.id,
    name: service.name,
    category: label(service.categories[0]),
    specialty: label(service.specialties[0]),
    providedBy: service.providedBy.display || service.providedBy.reference,
    appointmentRequired: service.appointmentRequired,
    active: service.active,
    lastUpdated: service.lastUpdated ?? "",
  };
}
