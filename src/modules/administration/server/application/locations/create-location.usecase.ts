import type { Actor } from "@/modules/shared/entities/auth/actor";
import { physicalTypeCodeOf, type Location } from "../../../entities/location";
import type { LocationCommand, LocationsService } from "../../domain/locations.service";
import { assertLocationPlacement } from "./location-placement";
import { normaliseLocation } from "./normalise-location";

/** Creates a location (see `normaliseLocation` and `assertLocationPlacement` for the rules applied first). */
export const createLocationUseCase =
  (service: LocationsService) =>
  async (actor: Actor, command: LocationCommand): Promise<Location> => {
    const normalised = normaliseLocation(command);
    await assertLocationPlacement(service, actor, {
      parentReference: normalised.partOf.reference,
      physicalTypeCode: physicalTypeCodeOf(normalised.physicalType),
      active: normalised.status === "active",
    });
    return service.create(actor, normalised);
  };

export type CreateLocation = ReturnType<typeof createLocationUseCase>;
