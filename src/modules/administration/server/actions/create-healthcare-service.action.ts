"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { HealthcareServiceFormSchema } from "../../entities/healthcare-service";
import { createHealthcareServiceController } from "../interface-adapters/healthcare-services/healthcare-service.controllers";

/** Creates a service. Needs `healthcare_service:create` (checked here, and again by the gateway from the token). */
export const createHealthcareServiceAction = permissionAction("healthcare_service:create")
  .metadata({ name: "administration.healthcareService.create" })
  .inputSchema(HealthcareServiceFormSchema)
  .action(async ({ parsedInput }) => createHealthcareServiceController(parsedInput));
