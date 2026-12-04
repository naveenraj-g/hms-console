"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteHealthcareServiceController } from "../interface-adapters/healthcare-services/healthcare-service.controllers";

/** Deletes a service. Needs `healthcare_service:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteHealthcareServiceAction = permissionAction("healthcare_service:delete")
  .metadata({ name: "administration.healthcareService.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteHealthcareServiceController(parsedInput.id));
