import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Endpoint } from "../../../entities/endpoint";
import type { EndpointsService } from "../../domain/endpoints.service";

/** One endpoint by id (NOT_FOUND when it does not exist). */
export const getEndpointUseCase =
  (service: EndpointsService) =>
  (actor: Actor, id: string): Promise<Endpoint> =>
    service.get(actor, id);

export type GetEndpoint = ReturnType<typeof getEndpointUseCase>;
