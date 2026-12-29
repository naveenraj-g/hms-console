"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteDeviceDefinitionController } from "../../interface-adapters/device-definitions";

const DeleteSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });

/** Deletes a device definition. Needs `device_definition:delete`. */
export const deleteDeviceDefinitionAction = permissionAction("device_definition:delete")
  .metadata({ name: "administration.deviceDefinition.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteDeviceDefinitionController(parsedInput.id));
