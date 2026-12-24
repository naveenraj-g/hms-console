"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { GenerateInvoiceSchema } from "../../../entities/billing";
import { generateInvoiceController } from "../../interface-adapters/billing";

/** Issues one invoice for the charges on the bill. */
export const generateInvoiceAction = permissionAction("invoice:create")
  .metadata({ name: "billing.generateInvoice" })
  .inputSchema(GenerateInvoiceSchema)
  .action(async ({ parsedInput }) => generateInvoiceController(parsedInput));
