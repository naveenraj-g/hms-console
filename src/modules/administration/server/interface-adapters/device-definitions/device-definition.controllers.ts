import "server-only";

import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import { getActor } from "@/modules/shared/server/auth/actor";
import type {
  DeviceDefinition,
  TDeviceDefinitionForm,
  TDeviceDefinitionUpdate,
} from "../../../entities/device-definition";
import { administration } from "../../di";
import type { DeviceDefinitionOption } from "./device-definition.option";
import { deviceDefinitionName } from "./device-definition.presenter";

/** Entry point for the "device definition" picker (search as you type). */
export async function searchDeviceDefinitionOptionsController(text: string): Promise<DeviceDefinitionOption[]> {
  return administration("SearchDeviceDefinitionOptions")(await getActor(), text);
}

/** Entry point for the edit page. */
export async function getDeviceDefinitionController(id: string): Promise<DeviceDefinition> {
  return administration("GetDeviceDefinition")(await getActor(), id);
}

/** Entry point for the quick-view drawer: one device definition, and its FHIR JSON. */
export async function viewDeviceDefinitionController(id: string): Promise<ResourceView<DeviceDefinition>> {
  return administration("ViewDeviceDefinition")(await getActor(), id);
}

export async function createDeviceDefinitionController(
  input: TDeviceDefinitionForm,
): Promise<{ id: string; name: string }> {
  const created = await administration("CreateDeviceDefinition")(await getActor(), input);
  return { id: created.id, name: deviceDefinitionName(created) };
}

export async function createDeviceDefinitionFromJsonController(json: string): Promise<{ id: string; name: string }> {
  const created = await administration("CreateDeviceDefinitionFromJson")(await getActor(), json);
  return { id: created.id, name: deviceDefinitionName(created) };
}

export async function updateDeviceDefinitionController(
  input: TDeviceDefinitionUpdate,
): Promise<{ id: string; name: string }> {
  const { id, ...command } = input;
  const updated = await administration("UpdateDeviceDefinition")(await getActor(), id, command);
  return { id: updated.id, name: deviceDefinitionName(updated) };
}

export async function deleteDeviceDefinitionController(id: string): Promise<void> {
  await administration("DeleteDeviceDefinition")(await getActor(), id);
}
