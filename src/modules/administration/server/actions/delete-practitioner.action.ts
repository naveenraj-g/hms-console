"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deletePractitionerController } from "../interface-adapters/practitioners/practitioner.controllers";

/** Deletes a practitioner. Needs `practitioner:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deletePractitionerAction = permissionAction("practitioner:delete")
  .metadata({ name: "administration.practitioner.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deletePractitionerController(parsedInput.id));
