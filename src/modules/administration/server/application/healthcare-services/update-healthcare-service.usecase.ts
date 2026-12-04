import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HealthcareService } from "../../../entities/healthcare-service";
import type { HealthcareServiceCommand, HealthcareServicesService } from "../../domain/healthcare-services.service";
import { normaliseHealthcareService } from "./normalise-healthcare-service";

/** Updates a service with everything the form holds; elements left empty are removed from the record. */
export const updateHealthcareServiceUseCase =
  (service: HealthcareServicesService) =>
  (actor: Actor, id: string, command: HealthcareServiceCommand): Promise<HealthcareService> =>
    service.update(actor, id, normaliseHealthcareService(command));

export type UpdateHealthcareService = ReturnType<typeof updateHealthcareServiceUseCase>;
