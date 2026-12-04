"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deletePractitionerRoleController } from "../interface-adapters/practitioner-roles/practitioner-role.controllers";

/** Deletes a practitionerRole. Needs `practitioner_role:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deletePractitionerRoleAction = permissionAction("practitioner_role:delete")
  .metadata({ name: "administration.practitionerRole.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deletePractitionerRoleController(parsedInput.id));
