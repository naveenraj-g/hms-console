"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { WithdrawDoseSchema } from "../../../entities/mar";
import { withdrawDoseController } from "../../interface-adapters/mar";

/** Marks a recorded dose as entered in error (it stays on record); the dose can then be recorded again. */
export const withdrawDoseAction = permissionAction("medication_administration:update")
  .metadata({ name: "nurse.mar.withdraw" })
  .inputSchema(WithdrawDoseSchema)
  .action(async ({ parsedInput }) => withdrawDoseController(parsedInput));
