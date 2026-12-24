"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SetPriceSchema } from "../../../entities/billing";
import { setPriceController } from "../../interface-adapters/billing";

/** Changes a charge's amount, with the reason. */
export const setPriceAction = permissionAction("charge_item:update")
  .metadata({ name: "billing.setPrice" })
  .inputSchema(SetPriceSchema)
  .action(async ({ parsedInput }) => setPriceController(parsedInput));
