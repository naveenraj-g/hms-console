import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Endpoint, TEndpointForm } from "../../../entities/endpoint";
import type { EndpointsService } from "../../domain/endpoints.service";
import { normaliseEndpoint } from "./normalise-endpoint";

/** Updates a endpoint with everything the form holds; elements left empty are removed from the record. */
export const updateEndpointUseCase =
  (service: EndpointsService) =>
  (actor: Actor, id: string, command: TEndpointForm): Promise<Endpoint> =>
    service.update(actor, id, normaliseEndpoint(command));

export type UpdateEndpoint = ReturnType<typeof updateEndpointUseCase>;
