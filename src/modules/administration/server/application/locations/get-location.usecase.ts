import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Location } from "../../../entities/location";
import type { LocationsService } from "../../domain/locations.service";

/** One location by id (NOT_FOUND when it does not exist). */
export const getLocationUseCase =
  (service: LocationsService) =>
  (actor: Actor, id: string): Promise<Location> =>
    service.get(actor, id);

export type GetLocation = ReturnType<typeof getLocationUseCase>;
