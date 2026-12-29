import type { DeviceDefinition } from "../../../entities/device-definition";
import { deviceDefinitionName } from "./device-definition.presenter";

/** A DeviceDefinition as offered in a picker. */
export interface DeviceDefinitionOption {
  /** FHIR reference, "DeviceDefinition/123". */
  reference: string;
  name: string;
}

export const toDeviceDefinitionOption = (item: DeviceDefinition): DeviceDefinitionOption => ({
  reference: `DeviceDefinition/${item.id}`,
  name: deviceDefinitionName(item),
});
