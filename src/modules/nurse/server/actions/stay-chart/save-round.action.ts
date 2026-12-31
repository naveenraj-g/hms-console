"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SaveRoundSchema } from "../../../entities/stay-chart";
import { saveRoundController } from "../../interface-adapters/stay-chart";

/** Adds a round to an inpatient's chart or changes one (`roundId`), through the gateway with the nurse's own token. */
export const saveRoundAction = permissionAction("observation:create")
  .metadata({ name: "nurse.stayChart.save" })
  .inputSchema(SaveRoundSchema)
  .action(async ({ parsedInput }) => saveRoundController(parsedInput));
