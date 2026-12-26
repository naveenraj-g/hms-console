"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { AddMedicinesToBillSchema } from "../../../entities/billing";
import { addMedicinesToBillController } from "../../interface-adapters/billing";

/** Puts the chosen medicines on the bill (a planned ChargeItem each, for the units given). */
export const addMedicinesToBillAction = permissionAction("charge_item:create")
  .metadata({ name: "billing.addMedicinesToBill" })
  .inputSchema(AddMedicinesToBillSchema)
  .action(async ({ parsedInput }) => addMedicinesToBillController(parsedInput));
