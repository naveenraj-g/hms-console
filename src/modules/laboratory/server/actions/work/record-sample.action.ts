"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { RecordSampleSchema } from "../../../entities/lab-work";
import { recordSampleController } from "../../interface-adapters/work";

/** Records the sample taken for an accepted order (a Specimen). */
export const recordSampleAction = permissionAction("specimen:create")
  .metadata({ name: "laboratory.work.recordSample" })
  .inputSchema(RecordSampleSchema)
  .action(async ({ parsedInput }) => recordSampleController(parsedInput));
