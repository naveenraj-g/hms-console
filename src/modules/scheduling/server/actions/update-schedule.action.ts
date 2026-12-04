"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ScheduleUpdateSchema } from "../../entities/schedule";
import { updateScheduleController } from "../interface-adapters/schedules/schedule.controllers";

/** Updates a schedule. Needs `schedule:update`. */
export const updateScheduleAction = permissionAction("schedule:update")
  .metadata({ name: "scheduling.schedule.update" })
  .inputSchema(ScheduleUpdateSchema)
  .action(async ({ parsedInput }) => updateScheduleController(parsedInput));
