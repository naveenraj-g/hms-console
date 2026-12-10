"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { AppointmentChangeSchema } from "../../../entities/appointment";
import { changeAppointmentController } from "../../interface-adapters/appointments";

/** Marks an appointment arrived or completed, edits its type and reason, or cancels it. Needs `appointment:update`. */
export const changeAppointmentAction = permissionAction("appointment:update")
  .metadata({ name: "scheduling.appointment.change" })
  .inputSchema(AppointmentChangeSchema)
  .action(async ({ parsedInput }) => changeAppointmentController(parsedInput));
