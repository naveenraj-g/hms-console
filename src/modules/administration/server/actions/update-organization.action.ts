"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { OrganizationUpdateSchema } from "../../entities/organization";
import { updateOrganizationController } from "../interface-adapters/organizations/update-organization.controller";

/** Updates an organization. Needs `organization:update` (checked here, and again by the gateway from the token). */
export const updateOrganizationAction = permissionAction("organization:update")
  .metadata({ name: "administration.organization.update" })
  .inputSchema(OrganizationUpdateSchema)
  .action(async ({ parsedInput }) => updateOrganizationController(parsedInput));
