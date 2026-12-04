"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { CoverageFormSchema } from "../../entities/coverage";
import { createCoverageController } from "../interface-adapters/coverages/coverage.controllers";

/** Creates a coverage. Needs `coverage:create` (checked here, and again by the gateway from the token). */
export const createCoverageAction = permissionAction("coverage:create")
  .metadata({ name: "patients.coverage.create" })
  .inputSchema(CoverageFormSchema)
  .action(async ({ parsedInput }) => createCoverageController(parsedInput));
