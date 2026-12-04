"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteCoverageController } from "../interface-adapters/coverages/coverage.controllers";

/** Deletes a coverage. Needs `coverage:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteCoverageAction = permissionAction("coverage:delete")
  .metadata({ name: "patients.coverage.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteCoverageController(parsedInput.id));
