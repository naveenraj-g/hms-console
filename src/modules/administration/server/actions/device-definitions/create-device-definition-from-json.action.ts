"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { createDeviceDefinitionFromJsonController } from "../../interface-adapters/device-definitions";

const RawFhirSchema = z.record(z.string(), z.unknown());

/** Creates a device definition from raw FHIR JSON. Needs `device_definition:create`. */
export const createDeviceDefinitionFromJsonAction = permissionAction("device_definition:create")
  .metadata({ name: "administration.deviceDefinition.createFromJson" })
  .inputSchema(RawFhirSchema)
  .action(async ({ parsedInput }) => createDeviceDefinitionFromJsonController(parsedInput));
