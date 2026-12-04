import type { HealthcareService } from "../../../entities/healthcare-service";

/** A HealthcareService as offered in a picker. */
export interface HealthcareServiceOption {
  /** FHIR reference, "HealthcareService/123". */
  reference: string;
  name: string;
}

export const toHealthcareServiceOption = (service: HealthcareService): HealthcareServiceOption => ({
  reference: `HealthcareService/${service.id}`,
  name: service.name || service.id,
});
