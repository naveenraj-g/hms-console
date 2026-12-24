"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { AddToBillSchema } from "../../../entities/billing";
import { addToBillController } from "../../interface-adapters/billing";

/** Puts the chosen orders on the bill (a planned ChargeItem each). */
export const addToBillAction = permissionAction("charge_item:create")
  .metadata({ name: "billing.addToBill" })
  .inputSchema(AddToBillSchema)
  .action(async ({ parsedInput }) => addToBillController(parsedInput));
