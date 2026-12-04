import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { HealthcareService } from "../../../entities/healthcare-service";
import type { HealthcareServiceCommand, HealthcareServicesService } from "../../domain/healthcare-services.service";
import { normaliseHealthcareService } from "./normalise-healthcare-service";

/** Creates a service (see `normaliseHealthcareService` for the rules applied first). */
export const createHealthcareServiceUseCase =
  (service: HealthcareServicesService) =>
  (actor: Actor, command: HealthcareServiceCommand): Promise<HealthcareService> =>
    service.create(actor, normaliseHealthcareService(command));

export type CreateHealthcareService = ReturnType<typeof createHealthcareServiceUseCase>;
