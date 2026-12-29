import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type { DeviceDefinitionCommand, DeviceDefinitionsService } from "../../domain/device-definitions.service";
import { normaliseDeviceDefinition } from "./normalise-device-definition";

/** Updates an existing device definition by id. */
export const updateDeviceDefinitionUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, id: string, command: DeviceDefinitionCommand): Promise<DeviceDefinition> =>
    service.update(actor, id, normaliseDeviceDefinition(command));

export type UpdateDeviceDefinition = ReturnType<typeof updateDeviceDefinitionUseCase>;
