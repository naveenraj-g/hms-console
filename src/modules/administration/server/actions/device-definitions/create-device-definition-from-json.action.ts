"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createDeviceDefinitionFromJsonController } from "../../interface-adapters/device-definitions";

/** Creates a device definition from pasted FHIR JSON. Needs `device_definition:create`. */
export const createDeviceDefinitionFromJsonAction = permissionAction("device_definition:create")
  .metadata({ name: "administration.deviceDefinition.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createDeviceDefinitionFromJsonController(parsedInput.json));
