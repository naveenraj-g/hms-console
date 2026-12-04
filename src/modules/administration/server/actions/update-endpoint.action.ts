"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { EndpointUpdateSchema } from "../../entities/endpoint";
import { updateEndpointController } from "../interface-adapters/endpoints/endpoint.controllers";

/** Updates a endpoint. Needs `endpoint:update`. */
export const updateEndpointAction = permissionAction("endpoint:update")
  .metadata({ name: "administration.endpoint.update" })
  .inputSchema(EndpointUpdateSchema)
  .action(async ({ parsedInput }) => updateEndpointController(parsedInput));
