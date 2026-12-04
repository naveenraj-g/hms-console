"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteLocationController } from "../interface-adapters/locations/location.controllers";

/** Deletes a location. Needs `location:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteLocationAction = permissionAction("location:delete")
  .metadata({ name: "administration.location.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteLocationController(parsedInput.id));
