"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { OrganizationFormSchema } from "../../entities/organization";
import { createOrganizationController } from "../interface-adapters/organizations/create-organization.controller";

/**
 * Creates an organization. Needs the FHIR permission `organization:create` (checked here, and again by
 * the gateway from the token, which also decides the tenant). The use case and the gateway errors reach
 * the form as field errors or a message above it (see useActionForm).
 *
 * Reads are not cached yet, so there is nothing to invalidate. When a read gets `cacheTag("organizations")`,
 * call `updateTag("organizations")` here.
 */
export const createOrganizationAction = permissionAction("organization:create")
  .metadata({ name: "administration.organization.create" })
  .inputSchema(OrganizationFormSchema)
  .action(async ({ parsedInput }) => createOrganizationController(parsedInput));
