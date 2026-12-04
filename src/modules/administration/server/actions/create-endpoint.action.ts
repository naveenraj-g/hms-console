"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { EndpointFormSchema } from "../../entities/endpoint";
import { createEndpointController } from "../interface-adapters/endpoints/endpoint.controllers";

/** Creates a endpoint. Needs `endpoint:create` (checked here, and again by the gateway from the token). */
export const createEndpointAction = permissionAction("endpoint:create")
  .metadata({ name: "administration.endpoint.create" })
  .inputSchema(EndpointFormSchema)
  .action(async ({ parsedInput }) => createEndpointController(parsedInput));
