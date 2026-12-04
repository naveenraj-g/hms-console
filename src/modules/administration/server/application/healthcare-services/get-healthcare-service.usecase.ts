import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HealthcareService } from "../../../entities/healthcare-service";
import type { HealthcareServicesService } from "../../domain/healthcare-services.service";

/** One service by id (NOT_FOUND when it does not exist). */
export const getHealthcareServiceUseCase =
  (service: HealthcareServicesService) =>
  (actor: Actor, id: string): Promise<HealthcareService> =>
    service.get(actor, id);

export type GetHealthcareService = ReturnType<typeof getHealthcareServiceUseCase>;
