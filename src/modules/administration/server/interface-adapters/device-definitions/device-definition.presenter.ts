import type { DeviceDefinition, DeviceDefinitionRow } from "../../../entities/device-definition";

const conceptLabel = (concept?: DeviceDefinition["type"]) =>
  concept?.text ||
  concept?.coding.find((c) => c.display)?.display ||
  concept?.coding.find((c) => c.code)?.code ||
  "";

/** The name of a device definition: its first deviceName, else its modelNumber, else its type, else the id. */
export const deviceDefinitionName = (item: DeviceDefinition) =>
  item.deviceName.find((d) => d.name)?.name ||
  item.modelNumber ||
  conceptLabel(item.type) ||
  item.id;

/** A DeviceDefinition as a table row: plain strings and counts the UI renders directly. */
export function toDeviceDefinitionRow(item: DeviceDefinition): DeviceDefinitionRow {
  return {
    id: item.id,
    name: deviceDefinitionName(item),
    type: conceptLabel(item.type),
    manufacturer: item.manufacturerReference.display || item.manufacturerReference.reference || item.manufacturerString,
    modelNumber: item.modelNumber,
    capabilityCount: item.capability.length,
    lastUpdated: item.lastUpdated ?? "",
  };
}
