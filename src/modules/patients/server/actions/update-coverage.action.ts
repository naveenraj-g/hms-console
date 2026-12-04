"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { CoverageUpdateSchema } from "../../entities/coverage";
import { updateCoverageController } from "../interface-adapters/coverages/coverage.controllers";

/** Updates a coverage. Needs `coverage:update`. */
export const updateCoverageAction = permissionAction("coverage:update")
  .metadata({ name: "patients.coverage.update" })
  .inputSchema(CoverageUpdateSchema)
  .action(async ({ parsedInput }) => updateCoverageController(parsedInput));
