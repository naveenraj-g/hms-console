import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, ValidationError } from "@/modules/shared/server/errors";
import type { RecordSampleInput, RecordScanInput, ReleaseReportInput, SaveResultsInput } from "../../../entities/lab-work";
import type { LabWorkService } from "../../domain/work.service";
import { getWorkUseCase } from "./get-work.usecase";

/** Takes a sample for an accepted order (one sample per order). */
export const recordSampleUseCase = (service: LabWorkService) => async (actor: Actor, input: RecordSampleInput): Promise<void> => {
  const work = await getWorkUseCase(service)(actor, input.orderId);
  if (work.order.response?.status !== "accepted") throw new ConflictError("Accept the order before taking the sample");
  if (work.order.completed || work.report?.status === "final") throw new ConflictError("This order is finished");
  if (work.sample) throw new ConflictError("A sample is already recorded for this order");
  await service.recordSample(actor, work, input);
};

/** Records the scan done for an accepted imaging order (one scan per order). */
export const recordScanUseCase = (service: LabWorkService) => async (actor: Actor, input: RecordScanInput): Promise<void> => {
  const work = await getWorkUseCase(service)(actor, input.orderId, "radiology");
  if (work.order.response?.status !== "accepted") throw new ConflictError("Accept the order before the scan");
  if (work.order.completed || work.report?.status === "final") throw new ConflictError("This order is finished");
  if (work.scan) throw new ConflictError("A scan is already recorded for this order");
  await service.recordScan(actor, work, input);
};

/** Saves the values typed for the test (again, to correct them, until the report is final). */
export const saveResultsUseCase = (service: LabWorkService) => async (actor: Actor, input: SaveResultsInput): Promise<void> => {
  const work = await getWorkUseCase(service)(actor, input.orderId);
  if (work.discipline === "radiology" ? !work.scan : !work.sample) throw new ConflictError(work.discipline === "radiology" ? "Record the scan before the findings" : "Record the sample before the results");
  if (work.order.completed || work.report?.status === "final") throw new ConflictError("The report is final: the values can no longer be changed");
  // A measurement is a number, and a choice is one of its answers.
  const wrong = work.analytes.find((analyte) => {
    const typed = input.values[analyte.name]?.trim();
    if (!typed) return false;
    return analyte.kind === "number" ? !Number.isFinite(Number(typed)) : analyte.kind === "choice" ? !analyte.choices.includes(typed) : false;
  });
  if (wrong) throw new ValidationError("Type a number", { [`values.${wrong.name}`]: ["validation.invalidType"] });
  await service.saveResults(actor, work, input);
};

/** Releases the report as preliminary or final. A final report is not changed again. */
export const releaseReportUseCase = (service: LabWorkService) => async (actor: Actor, input: ReleaseReportInput): Promise<void> => {
  const work = await getWorkUseCase(service)(actor, input.orderId);
  if (work.results.length === 0) throw new ConflictError("Save the results before the report");
  if (work.report?.status === "final" || work.order.completed) throw new ConflictError("The report is already final");
  await service.release(actor, work, input);
};

export type RecordScan = ReturnType<typeof recordScanUseCase>;
export type RecordSample = ReturnType<typeof recordSampleUseCase>;
export type SaveResults = ReturnType<typeof saveResultsUseCase>;
export type ReleaseReport = ReturnType<typeof releaseReportUseCase>;
