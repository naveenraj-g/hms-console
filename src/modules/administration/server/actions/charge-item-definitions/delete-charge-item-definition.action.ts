"use server";

import { z } from "zod";
import { FHIR_ID } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { deleteChargeItemDefinitionController } from "../../interface-adapters/charge-item-definitions";

const DeleteSchema = z.object({ id: z.string().regex(FHIR_ID) });

/** Deletes a charge item definition. Needs `charge_item_definition:delete`. */
export const deleteChargeItemDefinitionAction = permissionAction("charge_item_definition:delete")
  .metadata({ name: "administration.chargeItemDefinition.delete" })
  .inputSchema(DeleteSchema)
  .action(async ({ parsedInput }) => deleteChargeItemDefinitionController(parsedInput.id));

