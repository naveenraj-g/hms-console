import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type { DeviceDefinitionCommand, DeviceDefinitionsService } from "../../domain/device-definitions.service";
import { normaliseDeviceDefinition } from "./normalise-device-definition";

/** Creates a device definition from the form command. */
export const createDeviceDefinitionUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, command: DeviceDefinitionCommand): Promise<DeviceDefinition> =>
    service.create(actor, normaliseDeviceDefinition(command));

export type CreateDeviceDefinition = ReturnType<typeof createDeviceDefinitionUseCase>;
