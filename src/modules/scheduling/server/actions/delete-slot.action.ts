"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteSlotController } from "../interface-adapters/slots/slot.controllers";

/** Deletes a slot. Needs `slot:delete`. The FHIR server may refuse (e.g. others still point at it). */
export const deleteSlotAction = permissionAction("slot:delete")
  .metadata({ name: "scheduling.slot.delete" })
  .inputSchema(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }))
  .action(async ({ parsedInput }) => deleteSlotController(parsedInput.id));
