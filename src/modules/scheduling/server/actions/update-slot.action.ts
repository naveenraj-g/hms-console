"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SlotUpdateSchema } from "../../entities/slot";
import { updateSlotController } from "../interface-adapters/slots/slot.controllers";

/** Updates a slot. Needs `slot:update`. */
export const updateSlotAction = permissionAction("slot:update")
  .metadata({ name: "scheduling.slot.update" })
  .inputSchema(SlotUpdateSchema)
  .action(async ({ parsedInput }) => updateSlotController(parsedInput));
