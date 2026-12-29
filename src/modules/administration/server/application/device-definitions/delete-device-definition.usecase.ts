import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DeviceDefinitionsService } from "../../domain/device-definitions.service";

/** Deletes a device definition by id. */
export const deleteDeviceDefinitionUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteDeviceDefinition = ReturnType<typeof deleteDeviceDefinitionUseCase>;
