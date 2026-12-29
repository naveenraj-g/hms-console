"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { DeviceDefinitionFormSchema } from "../../../entities/device-definition";
import { createDeviceDefinitionController } from "../../interface-adapters/device-definitions";

/** Creates a device definition. Needs `device_definition:create`. */
export const createDeviceDefinitionAction = permissionAction("device_definition:create")
  .metadata({ name: "administration.deviceDefinition.create" })
  .inputSchema(DeviceDefinitionFormSchema)
  .action(async ({ parsedInput }) => createDeviceDefinitionController(parsedInput));
