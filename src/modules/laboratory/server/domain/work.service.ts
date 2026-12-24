import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { LabReportResources } from "../../entities/lab-report-view";
import type { LabWork, RecordSampleInput, RecordScanInput, ReleaseReportInput, SaveResultsInput } from "../../entities/lab-work";

/** What the laboratory needs to work on one order (the "port"): the sample, the values and the report. */
export interface LabWorkService {
  /** The order with everything recorded for it so far, or null when there is no such order. */
  read(actor: Actor, orderId: string): Promise<LabWork | null>;
  recordSample(actor: Actor, work: LabWork, input: RecordSampleInput): Promise<void>;
  /** Records the scan done for an accepted imaging order (an ImagingStudy). */
  recordScan(actor: Actor, work: LabWork, input: RecordScanInput): Promise<void>;
  saveResults(actor: Actor, work: LabWork, input: SaveResultsInput): Promise<void>;
  /** Releases (or finalises) the report; a final report also completes the order. */
  release(actor: Actor, work: LabWork, input: ReleaseReportInput): Promise<void>;
  /** Every FHIR resource behind one order's report (the report, sample, values, order and task), as the server holds them. */
  resources(actor: Actor, orderId: string): Promise<LabReportResources>;
}
