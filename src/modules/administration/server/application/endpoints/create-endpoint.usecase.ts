import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Endpoint, TEndpointForm } from "../../../entities/endpoint";
import type { EndpointsService } from "../../domain/endpoints.service";
import { normaliseEndpoint } from "./normalise-endpoint";

/** Creates a endpoint (see `normaliseEndpoint` for the rules applied first). */
export const createEndpointUseCase =
  (service: EndpointsService) =>
  (actor: Actor, command: TEndpointForm): Promise<Endpoint> =>
    service.create(actor, normaliseEndpoint(command));

export type CreateEndpoint = ReturnType<typeof createEndpointUseCase>;
