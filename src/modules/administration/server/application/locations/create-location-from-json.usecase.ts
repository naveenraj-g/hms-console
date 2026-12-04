import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Location } from "../../../entities/location";
import type { LocationsService } from "../../domain/locations.service";
import { assertLocationPlacement, placementFromFhir } from "./location-placement";

/**
 * Creates a Location from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The same placement rules as the form apply to its `partOf`; the FHIR server validates the rest.
 */
export const createLocationFromJsonUseCase =
  (service: LocationsService) =>
  async (actor: Actor, json: string): Promise<Location> => {
    const resource = parseFhirResourceJson(json, "Location");
    await assertLocationPlacement(service, actor, placementFromFhir(resource));
    return service.createFromFhir(actor, resource);
  };

export type CreateLocationFromJson = ReturnType<typeof createLocationFromJsonUseCase>;
