"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ChargeItemDefinitionUpdateSchema } from "../../../entities/charge-item-definition";
import { updateChargeItemDefinitionController } from "../../interface-adapters/charge-item-definitions";

/** Updates a charge item definition. Needs `charge_item_definition:update`. */
export const updateChargeItemDefinitionAction = permissionAction("charge_item_definition:update")
  .metadata({ name: "administration.chargeItemDefinition.update" })
  .inputSchema(ChargeItemDefinitionUpdateSchema)
  .action(async ({ parsedInput }) => updateChargeItemDefinitionController(parsedInput));

