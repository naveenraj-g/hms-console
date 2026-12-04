"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteEndpointController } from "../interface-adapters/endpoints/endpoint.controllers";

/** Deletes a endpoint. Needs `endpoint:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteEndpointAction = permissionAction("endpoint:delete")
  .metadata({ name: "administration.endpoint.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteEndpointController(parsedInput.id));
