"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { RemoveChargeSchema } from "../../../entities/billing";
import { removeChargeController } from "../../interface-adapters/billing";

/** Takes a charge off the bill being made. */
export const removeChargeAction = permissionAction("charge_item:update")
  .metadata({ name: "billing.removeCharge" })
  .inputSchema(RemoveChargeSchema)
  .action(async ({ parsedInput }) => removeChargeController(parsedInput));
