import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Location } from "../../../entities/location";
import type { LocationsService } from "../../domain/locations.service";

/** One location for the quick-view drawer: the record and its FHIR JSON (NOT_FOUND when it does not exist). */
export const viewLocationUseCase =
  (service: LocationsService) =>
  (actor: Actor, id: string): Promise<ResourceView<Location>> =>
    service.view(actor, id);

export type ViewLocation = ReturnType<typeof viewLocationUseCase>;
