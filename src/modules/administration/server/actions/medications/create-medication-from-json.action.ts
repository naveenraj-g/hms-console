"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { createMedicationFromJsonController } from "../../interface-adapters/medications";

const RawFhirSchema = z.record(z.string(), z.unknown());

/** Creates a medication from raw FHIR JSON. Needs `medication:create`. */
export const createMedicationFromJsonAction = permissionAction("medication:create")
  .metadata({ name: "administration.medication.createFromJson" })
  .inputSchema(RawFhirSchema)
  .action(async ({ parsedInput }) => createMedicationFromJsonController(parsedInput));
