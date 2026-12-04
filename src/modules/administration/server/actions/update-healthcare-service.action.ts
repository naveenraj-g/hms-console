"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { HealthcareServiceUpdateSchema } from "../../entities/healthcare-service";
import { updateHealthcareServiceController } from "../interface-adapters/healthcare-services/healthcare-service.controllers";

/** Updates a service. Needs `healthcare_service:update`. */
export const updateHealthcareServiceAction = permissionAction("healthcare_service:update")
  .metadata({ name: "administration.healthcareService.update" })
  .inputSchema(HealthcareServiceUpdateSchema)
  .action(async ({ parsedInput }) => updateHealthcareServiceController(parsedInput));
