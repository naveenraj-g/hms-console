"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteScheduleController } from "../interface-adapters/schedules/schedule.controllers";

/** Deletes a schedule. Needs `schedule:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteScheduleAction = permissionAction("schedule:delete")
  .metadata({ name: "scheduling.schedule.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteScheduleController(parsedInput.id));
