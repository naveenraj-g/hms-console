"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { MarkPaidSchema } from "../../../entities/billing";
import { markPaidController } from "../../interface-adapters/billing";

/** The patient paid: the invoice is balanced. */
export const markPaidAction = permissionAction("invoice:update")
  .metadata({ name: "billing.markPaid" })
  .inputSchema(MarkPaidSchema)
  .action(async ({ parsedInput }) => markPaidController(parsedInput));
