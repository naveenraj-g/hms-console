"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SlotFormSchema } from "../../entities/slot";
import { createSlotController } from "../interface-adapters/slots/slot.controllers";

/** Creates a slot. Needs `slot:create` (checked here, and again by the gateway from the token). */
export const createSlotAction = permissionAction("slot:create")
  .metadata({ name: "scheduling.slot.create" })
  .inputSchema(SlotFormSchema)
  .action(async ({ parsedInput }) => createSlotController(parsedInput));
