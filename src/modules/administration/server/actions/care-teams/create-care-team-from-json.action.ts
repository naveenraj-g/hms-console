"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createCareTeamFromJsonController } from "../../interface-adapters/care-teams";

/** Creates a care team from pasted FHIR JSON. Needs `care_team:create`. */
export const createCareTeamFromJsonAction = permissionAction("care_team:create")
  .metadata({ name: "administration.careTeam.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createCareTeamFromJsonController(parsedInput.json));
