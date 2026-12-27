"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteMedicationController } from "../../interface-adapters/medications";

const DeleteSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });

/** Deletes a medication. Needs `medication:delete`. */
export const deleteMedicationAction = permissionAction("medication:delete")
  .metadata({ name: "administration.medication.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteMedicationController(parsedInput.id));
