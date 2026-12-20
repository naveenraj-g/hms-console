"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SaveVitalsSchema } from "../../../entities/vitals";
import { saveVitalsController } from "../../interface-adapters/vitals";

/** Adds a reading or changes one (`readingId`). The first reading starts the visit's encounter (through the gateway). */
export const saveVitalsAction = permissionAction("observation:create")
  .metadata({ name: "nurse.vitals.save" })
  .inputSchema(SaveVitalsSchema)
  .action(async ({ parsedInput }) => saveVitalsController(parsedInput));
