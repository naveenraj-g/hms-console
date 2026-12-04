import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { HealthcareService } from "../../../entities/healthcare-service";
import type { HealthcareServicesService } from "../../domain/healthcare-services.service";

/**
 * Creates a HealthcareService from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createHealthcareServiceFromJsonUseCase =
  (service: HealthcareServicesService) =>
  (actor: Actor, json: string): Promise<HealthcareService> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "HealthcareService"));

export type CreateHealthcareServiceFromJson = ReturnType<typeof createHealthcareServiceFromJsonUseCase>;
