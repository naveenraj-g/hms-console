import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Endpoint } from "../../../entities/endpoint";
import type { EndpointsService } from "../../domain/endpoints.service";

/**
 * Creates a Endpoint from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createEndpointFromJsonUseCase =
  (service: EndpointsService) =>
  (actor: Actor, json: string): Promise<Endpoint> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Endpoint"));

export type CreateEndpointFromJson = ReturnType<typeof createEndpointFromJsonUseCase>;
