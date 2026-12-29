import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type { DeviceDefinitionsService } from "../../domain/device-definitions.service";

/** Creates a device definition from a raw FHIR JSON document. */
export const createDeviceDefinitionFromJsonUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, fhir: Record<string, unknown>): Promise<DeviceDefinition> =>
    service.createFromJson(actor, fhir);

export type CreateDeviceDefinitionFromJson = ReturnType<typeof createDeviceDefinitionFromJsonUseCase>;
