import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import { physicalTypeCodeOf, type Location } from "../../../entities/location";
import type { LocationCommand, LocationsService } from "../../domain/locations.service";
import { assertLocationPlacement } from "./location-placement";
import { normaliseLocation } from "./normalise-location";

/**
 * Updates a location with everything the form holds; elements left empty are removed from the record.
 * When the parent or the kind of place changes, the placement rules apply; an unchanged placement is not
 * checked again, so an old record can still be edited after its parent was deactivated. Switching it off is refused
 * while active records still depend on it (`assertNoDependencies`).
 */
export const updateLocationUseCase =
  (service: LocationsService) =>
  async (actor: Actor, id: string, command: LocationCommand): Promise<Location> => {
    const normalised = normaliseLocation(command);
    const existing = await service.get(actor, id);
    const physicalTypeCode = physicalTypeCodeOf(normalised.physicalType);
    if (normalised.partOf.reference !== existing.partOf.reference || physicalTypeCode !== physicalTypeCodeOf(existing.physicalType)) {
      await assertLocationPlacement(service, actor, { id, parentReference: normalised.partOf.reference, physicalTypeCode, active: normalised.status === "active" });
    }
    // Switching a location off while others still depend on it (an occupied bed, active locations inside) is refused.
    if (existing.status === "active" && normalised.status !== "active") await assertNoDependencies(service, actor, id, "deactivate");
    return service.update(actor, id, normalised);
  };

export type UpdateLocation = ReturnType<typeof updateLocationUseCase>;
