import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Location } from "../../../entities/location";
import type { LocationCommand, LocationsService } from "../../domain/locations.service";
import { normaliseLocation } from "./normalise-location";

/** Creates a location (see `normaliseLocation` for the rules applied first). */
export const createLocationUseCase =
  (service: LocationsService) =>
  (actor: Actor, command: LocationCommand): Promise<Location> =>
    service.create(actor, normaliseLocation(command));

export type CreateLocation = ReturnType<typeof createLocationUseCase>;
