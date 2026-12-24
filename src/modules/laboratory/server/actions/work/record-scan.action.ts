"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { RecordScanSchema } from "../../../entities/lab-work";
import { recordScanController } from "../../interface-adapters/work";

/** Records the scan done for an accepted imaging order (an ImagingStudy). */
export const recordScanAction = permissionAction("imaging_study:create")
  .metadata({ name: "laboratory.work.recordScan" })
  .inputSchema(RecordScanSchema)
  .action(async ({ parsedInput }) => recordScanController(parsedInput));
