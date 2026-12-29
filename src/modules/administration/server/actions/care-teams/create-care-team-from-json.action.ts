"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { createCareTeamFromJsonController } from "../../interface-adapters/care-teams";

const RawFhirSchema = z.record(z.string(), z.unknown());

/** Creates a care team from raw FHIR JSON. Needs `care_team:create`. */
export const createCareTeamFromJsonAction = permissionAction("care_team:create")
  .metadata({ name: "administration.careTeam.createFromJson" })
  .inputSchema(RawFhirSchema)
  .action(async ({ parsedInput }) => createCareTeamFromJsonController(parsedInput));
