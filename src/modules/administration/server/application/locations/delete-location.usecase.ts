import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { LocationsService } from "../../domain/locations.service";

/** Deletes a location. The FHIR server decides whether it may go (for example it refuses while others point at it). */
export const deleteLocationUseCase =
  (service: LocationsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteLocation = ReturnType<typeof deleteLocationUseCase>;
