import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type { DeviceDefinitionsService } from "../../domain/device-definitions.service";

/** Loads one device definition and its FHIR JSON for the quick-view drawer. */
export const viewDeviceDefinitionUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, id: string): Promise<ResourceView<DeviceDefinition>> =>
    service.view(actor, id);

export type ViewDeviceDefinition = ReturnType<typeof viewDeviceDefinitionUseCase>;
