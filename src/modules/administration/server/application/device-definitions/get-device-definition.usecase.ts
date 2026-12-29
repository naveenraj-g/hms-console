import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type { DeviceDefinitionsService } from "../../domain/device-definitions.service";

/** Loads one device definition by id for editing. */
export const getDeviceDefinitionUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, id: string): Promise<DeviceDefinition> =>
    service.get(actor, id);

export type GetDeviceDefinition = ReturnType<typeof getDeviceDefinitionUseCase>;
