"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { WalkInBookingSchema } from "../../../entities/appointment";
import { bookWalkInController } from "../../interface-adapters/appointments";

/** Books a walk-in appointment. Needs `appointment:create` (checked here, and again by the gateway from the token). */
export const bookWalkInAction = permissionAction("appointment:create")
  .metadata({ name: "scheduling.appointment.bookWalkIn" })
  .inputSchema(WalkInBookingSchema)
  .action(async ({ parsedInput }) => bookWalkInController(parsedInput));
