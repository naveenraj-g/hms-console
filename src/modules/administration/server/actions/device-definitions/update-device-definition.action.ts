"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { DeviceDefinitionUpdateSchema } from "../../../entities/device-definition";
import { updateDeviceDefinitionController } from "../../interface-adapters/device-definitions";

/** Updates a device definition. Needs `device_definition:update`. */
export const updateDeviceDefinitionAction = permissionAction("device_definition:update")
  .metadata({ name: "administration.deviceDefinition.update" })
  .inputSchema(DeviceDefinitionUpdateSchema)
  .action(async ({ parsedInput }) => updateDeviceDefinitionController(parsedInput));
