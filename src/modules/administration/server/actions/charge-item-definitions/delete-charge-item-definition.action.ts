"use server";

import { z } from "zod";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteChargeItemDefinitionController } from "../../interface-adapters/charge-item-definitions";

const DeleteSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });

/** Deletes a charge item definition. Needs `charge_item_definition:delete`. */
export const deleteChargeItemDefinitionAction = permissionAction("charge_item_definition:delete")
  .metadata({ name: "administration.chargeItemDefinition.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteChargeItemDefinitionController(parsedInput.id));

