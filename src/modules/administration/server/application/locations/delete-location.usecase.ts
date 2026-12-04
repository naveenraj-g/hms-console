import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import type { LocationsService } from "../../domain/locations.service";

/** Deletes a location, unless something still depends on it (an occupied bed, locations inside it, services, schedules): those come first. */
export const deleteLocationUseCase =
  (service: LocationsService) =>
  async (actor: Actor, id: string): Promise<void> => {
    await assertNoDependencies(service, actor, id, "delete");
    await service.delete(actor, id);
  };

export type DeleteLocation = ReturnType<typeof deleteLocationUseCase>;
