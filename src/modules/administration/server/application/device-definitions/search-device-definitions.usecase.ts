import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { DeviceDefinitionsService } from "../../domain/device-definitions.service";
import {
  toDeviceDefinitionOption,
  type DeviceDefinitionOption,
} from "../../interface-adapters/device-definitions/device-definition.option";

/** The first device definitions matching the typed text, as links for a "pick one" field. */
export const searchDeviceDefinitionOptionsUseCase =
  (service: DeviceDefinitionsService) =>
  async (actor: Actor, text: string, limit = 20): Promise<DeviceDefinitionOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      page: 1,
      pageSize: clampLimit(limit),
    });
    return page.items.map(toDeviceDefinitionOption);
  };

export type SearchDeviceDefinitionOptions = ReturnType<typeof searchDeviceDefinitionOptionsUseCase>;
