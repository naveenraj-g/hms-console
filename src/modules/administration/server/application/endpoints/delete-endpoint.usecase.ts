import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { EndpointsService } from "../../domain/endpoints.service";

/** Deletes a endpoint. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteEndpointUseCase =
  (service: EndpointsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteEndpoint = ReturnType<typeof deleteEndpointUseCase>;
