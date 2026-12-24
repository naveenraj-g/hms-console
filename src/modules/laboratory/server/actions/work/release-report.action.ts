"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { ReleaseReportSchema } from "../../../entities/lab-work";
import { releaseReportController } from "../../interface-adapters/work";

/** Releases the report (preliminary or final); a final one also completes the order. */
export const releaseReportAction = permissionAction("diagnostic_report:create")
  .metadata({ name: "laboratory.work.releaseReport" })
  .inputSchema(ReleaseReportSchema)
  .action(async ({ parsedInput }) => releaseReportController(parsedInput));
