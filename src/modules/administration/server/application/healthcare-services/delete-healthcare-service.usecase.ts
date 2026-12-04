import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HealthcareServicesService } from "../../domain/healthcare-services.service";

/** Deletes a service. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteHealthcareServiceUseCase =
  (service: HealthcareServicesService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteHealthcareService = ReturnType<typeof deleteHealthcareServiceUseCase>;
