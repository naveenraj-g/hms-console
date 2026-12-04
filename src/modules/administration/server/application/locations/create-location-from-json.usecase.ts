import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Location } from "../../../entities/location";
import type { LocationsService } from "../../domain/locations.service";

/**
 * Creates a Location from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createLocationFromJsonUseCase =
  (service: LocationsService) =>
  (actor: Actor, json: string): Promise<Location> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Location"));

export type CreateLocationFromJson = ReturnType<typeof createLocationFromJsonUseCase>;
