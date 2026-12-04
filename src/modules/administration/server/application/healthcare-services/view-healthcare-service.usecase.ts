import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { HealthcareService } from "../../../entities/healthcare-service";
import type { HealthcareServicesService } from "../../domain/healthcare-services.service";

/** One healthcare service for the quick-view drawer: the record and its FHIR JSON (NOT_FOUND when it does not exist). */
export const viewHealthcareServiceUseCase =
  (service: HealthcareServicesService) =>
  (actor: Actor, id: string): Promise<ResourceView<HealthcareService>> =>
    service.view(actor, id);

export type ViewHealthcareService = ReturnType<typeof viewHealthcareServiceUseCase>;
