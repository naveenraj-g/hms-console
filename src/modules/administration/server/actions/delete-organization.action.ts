"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteOrganizationController } from "../interface-adapters/organizations/delete-organization.controller";

/** Deletes an organization. Needs `organization:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteOrganizationAction = permissionAction("organization:delete")
  .metadata({ name: "administration.organization.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteOrganizationController(parsedInput.id));
