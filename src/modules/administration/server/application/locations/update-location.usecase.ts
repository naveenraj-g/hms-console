import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import type { Location } from "../../../entities/location";
import type { LocationCommand, LocationsService } from "../../domain/locations.service";
import { normaliseLocation } from "./normalise-location";

/**
 * Updates a location with everything the form holds; elements left empty are removed from the record.
 * A location cannot be inside itself (the FHIR server also refuses longer loops).
 */
export const updateLocationUseCase =
  (service: LocationsService) =>
  (actor: Actor, id: string, command: LocationCommand): Promise<Location> => {
    if (command.partOf.reference === `Location/${id}`) {
      throw new ValidationError("A location cannot be part of itself", { "partOf.reference": ["validation.invalidOption"] });
    }
    return service.update(actor, id, normaliseLocation(command));
  };

export type UpdateLocation = ReturnType<typeof updateLocationUseCase>;
