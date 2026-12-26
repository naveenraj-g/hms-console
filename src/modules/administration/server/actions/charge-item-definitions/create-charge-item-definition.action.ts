"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ChargeItemDefinitionFormSchema } from "../../../entities/charge-item-definition";
import { createChargeItemDefinitionController } from "../../interface-adapters/charge-item-definitions";

/** Creates a charge item definition. Needs `charge_item_definition:create`. */
export const createChargeItemDefinitionAction = permissionAction("charge_item_definition:create")
  .metadata({ name: "administration.chargeItemDefinition.create" })
  .inputSchema(ChargeItemDefinitionFormSchema)
  .action(async ({ parsedInput }) => createChargeItemDefinitionController(parsedInput));

