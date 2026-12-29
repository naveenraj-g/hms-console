import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type { DeviceDefinitionsService, ListDeviceDefinitionsQuery } from "../../domain/device-definitions.service";
import type { Page } from "../../domain/organizations.service";

/** Lists device definitions (one page, matching the query). */
export const listDeviceDefinitionsUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, query: ListDeviceDefinitionsQuery): Promise<Page<DeviceDefinition>> =>
    service.list(actor, query);

export type ListDeviceDefinitions = ReturnType<typeof listDeviceDefinitionsUseCase>;
