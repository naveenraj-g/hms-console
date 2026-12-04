"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ScheduleFormSchema } from "../../entities/schedule";
import { createScheduleController } from "../interface-adapters/schedules/schedule.controllers";

/** Creates a schedule. Needs `schedule:create` (checked here, and again by the gateway from the token). */
export const createScheduleAction = permissionAction("schedule:create")
  .metadata({ name: "scheduling.schedule.create" })
  .inputSchema(ScheduleFormSchema)
  .action(async ({ parsedInput }) => createScheduleController(parsedInput));
