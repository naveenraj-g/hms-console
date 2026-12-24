"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SaveResultsSchema } from "../../../entities/lab-work";
import { saveResultsController } from "../../interface-adapters/work";

/** Saves the values of the test (one Observation each). */
export const saveResultsAction = permissionAction("observation:create")
  .metadata({ name: "laboratory.work.saveResults" })
  .inputSchema(SaveResultsSchema)
  .action(async ({ parsedInput }) => saveResultsController(parsedInput));
