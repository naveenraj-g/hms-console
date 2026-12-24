import type { Actor } from "@/modules/shared/entities/auth/actor";
import { logger } from "@/modules/shared/server/logging";
import { unstable_rethrow } from "next/navigation";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { findPerformer, inGroups, instant, WRITE } from "@/modules/shared/server/vitals/write-helpers";
import { fallbackAnalytes, flagOf, IMAGING_SECTIONS, rangeOf } from "../../../entities/lab-template";
import { isImaging } from "../../../entities/lab-order";
import { modalityName, type LabWork, type RecordSampleInput, type RecordScanInput, type ReleaseReportInput, type SaveResultsInput } from "../../../entities/lab-work";
import type { LabWorkService } from "../../domain/work.service";
import { readOrders } from "../orders/order.reader";
import { readTemplate, type LabTemplate } from "./definitions.reader";
import { loadReportResources } from "./report.documents";
import type { LabReportResources } from "../../../entities/lab-report-view";
import {
  createReport,
  createResult,
  createSpecimen,
  createStudy,
  searchReport,
  searchResults,
  searchSpecimen,
  searchStudy,
  updateReport,
  updateRequestStatus,
  updateResult,
  updateTaskStatus,
} from "./work.documents";
import { CONTRAST_PREFIX, FLAG_TEXT, REMARK_NAME, REPORT_SYSTEM, RESULT_SYSTEM, SPECIMEN_SYSTEM, STUDY_SYSTEM, toReport, toResults, toSample, toScan } from "./work.mapper";

const OBSERVATION_CATEGORY = "http://terminology.hl7.org/CodeSystem/observation-category";
const DICOM = "http://dicom.nema.org/resources/ontology/DCM";

/** A random number as digits, for a DICOM-style unique id (2.25.<number>, 38 digits at most). */
function randomOid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return BigInt(`0x${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`).toString();
}

/** One order's sample, values and report, through the gateway. Every write names the technician (her PractitionerRole, else her Practitioner). */
export class LabWorkGraphqlService implements LabWorkService {
  constructor(private readonly gateway: GraphQLClient) {}

  async read(actor: Actor, orderId: string): Promise<LabWork | null> {
    const { orders } = await readOrders(this.gateway, actor, [{ name: "_id", value: orderId }], 1);
    const order = orders[0];
    if (!order) return null;
    const radiology = isImaging(order.category);
    const [specimen, study, observations, report] = await Promise.all([
      radiology ? null : this.gateway.execute(searchSpecimen(`${SPECIMEN_SYSTEM}|${orderId}`), actor),
      radiology ? this.gateway.execute(searchStudy(`${STUDY_SYSTEM}|${orderId}`), actor) : null,
      this.gateway.execute(searchResults(orderId), actor),
      this.gateway.execute(searchReport(orderId), actor),
    ]);
    const { results, remark } = toResults(observations.searchFhirObservations.observations);
    const template = await this.template(actor, order.testCode);
    // The values come from the test's definition; an order without one takes the built-in list.
    const analytes = template && template.analytes.length > 0 ? template.analytes : radiology ? IMAGING_SECTIONS : fallbackAnalytes(order.test);
    const names = analytes.map((analyte) => analyte.name);
    results.sort((a, b) => names.indexOf(a.analyte) - names.indexOf(b.analyte));
    const sampleNode = specimen?.searchFhirSpecimens.specimens[0];
    const scanNode = study?.searchFhirImagingStudies.imagingStudies[0];
    const reportNode = report.searchFhirDiagnosticReports.diagnosticReports[0];
    return {
      order,
      discipline: radiology ? "radiology" : "pathology",
      sample: sampleNode ? toSample(sampleNode) : null,
      scan: scanNode ? toScan(scanNode) : null,
      results,
      remark,
      report: reportNode ? toReport(reportNode) : null,
      analytes,
      guide: template?.guide ?? null,
      definition: template?.definition ?? null,
    };
  }

  /**
   * The test's definition, or null. Not having one (or not being allowed to read it) must not stop the laboratory working,
   * so a failure falls back to the built-in list; it is logged, because a missing permission would otherwise go unnoticed.
   */
  private async template(actor: Actor, code: string): Promise<LabTemplate | null> {
    if (!code) return null;
    try {
      return await readTemplate(this.gateway, actor, code);
    } catch (error) {
      unstable_rethrow(error);
      logger.warn("Could not read the test's definition; using the built-in list", { code, requestId: actor.requestId, reason: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
      return null;
    }
  }

  async recordSample(actor: Actor, work: LabWork, input: RecordSampleInput): Promise<void> {
    const performer = await findPerformer(this.gateway, actor);
    await this.gateway.execute(
      createSpecimen({
        resourceType: "Specimen",
        identifier: [{ system: SPECIMEN_SYSTEM, value: work.order.id }],
        status: "available",
        subject: { reference: `Patient/${work.order.patient.id}` },
        request: [{ reference: `ServiceRequest/${work.order.id}` }],
        type: { text: input.type },
        collection: {
          collectedDateTime: input.collectedAt || instant(),
          collector: performer,
          ...(input.volume && { quantity: { value: Number(input.volume), unit: "mL" } }),
          ...(input.method && { method: { text: input.method } }),
        },
        ...(input.container && {
          container: [{ type: { text: input.container }, ...(work.guide?.additive && input.container === work.guide.container && { additiveCodeableConcept: { text: work.guide.additive } }) }],
        }),
        ...(input.note && { note: [{ text: input.note }] }),
      }),
      actor,
      WRITE,
    );
    if (work.order.response) await this.gateway.execute(updateTaskStatus(work.order.response.taskId, "in-progress"), actor, WRITE);
  }

  async recordScan(actor: Actor, work: LabWork, input: RecordScanInput): Promise<void> {
    const modality = { system: DICOM, code: input.modality, display: modalityName(input.modality) };
    await this.gateway.execute(
      createStudy({
        resourceType: "ImagingStudy",
        identifier: [{ system: STUDY_SYSTEM, value: work.order.id }],
        status: "available",
        subject: { reference: `Patient/${work.order.patient.id}` },
        basedOn: [{ reference: `ServiceRequest/${work.order.id}` }],
        started: input.startedAt || instant(),
        modality: [modality],
        description: work.order.test,
        // A series needs its own DICOM-style unique id: an OID under 2.25 made from a random number (the standard way when there is no PACS).
        series: [{ uid: `2.25.${randomOid()}`, number: 1, modality, description: input.bodyPart }],
        ...((input.contrast || input.note) && {
          note: [...(input.contrast ? [{ text: `${CONTRAST_PREFIX}${input.contrast}` }] : []), ...(input.note ? [{ text: input.note }] : [])],
        }),
      }),
      actor,
      WRITE,
    );
    if (work.order.response) await this.gateway.execute(updateTaskStatus(work.order.response.taskId, "in-progress"), actor, WRITE);
  }

  async saveResults(actor: Actor, work: LabWork, input: SaveResultsInput): Promise<void> {
    const radiology = work.discipline === "radiology";
    if (radiology ? !work.scan : !work.sample) return;
    const performer = await findPerformer(this.gateway, actor);
    const existing = await this.gateway.execute(searchResults(work.order.id), actor);
    const idOf = new Map(
      existing.searchFhirObservations.observations.flatMap((node) => {
        const key = node.identifier?.find((item) => item.system === RESULT_SYSTEM)?.value;
        return key ? [[key, node.id] as const] : [];
      }),
    );
    const at = instant();
    const common = {
      status: "final",
      category: [{ coding: [{ system: OBSERVATION_CATEGORY, code: radiology ? "imaging" : "laboratory" }] }],
      subject: { reference: `Patient/${work.order.patient.id}` },
      basedOn: [{ reference: `ServiceRequest/${work.order.id}` }],
      // A value comes from the sample (pathology) or from the scan (radiology).
      ...(radiology ? { derivedFrom: [{ reference: `ImagingStudy/${work.scan?.id}` }] } : { specimen: { reference: `Specimen/${work.sample?.id}` } }),
      performer: [performer],
      effectiveDateTime: (radiology ? work.scan?.startedAt : work.sample?.collectedAt) || at,
      issued: at,
    };
    const gender = work.order.patient.gender === "female" ? "female" : "male";
    const writes: (() => Promise<unknown>)[] = [];
    const save = (name: string, body: Record<string, unknown>, patch: Record<string, unknown>) => {
      const key = `${work.order.id}:${name}`;
      const id = idOf.get(key);
      writes.push(() =>
        id
          ? this.gateway.execute(updateResult(id, patch), actor, WRITE)
          : this.gateway.execute(createResult({ resourceType: "Observation", identifier: [{ system: RESULT_SYSTEM, value: key }], ...common, code: codeOf(name), ...body }), actor, WRITE),
      );
    };
    // A value from the definition carries its LOINC code (no display: the name beside it is the report's own wording).
    const loincOf = new Map(work.analytes.filter((analyte) => analyte.code).map((analyte) => [analyte.name, analyte.code] as const));
    const codeOf = (name: string) => (loincOf.has(name) ? { coding: [{ system: "http://loinc.org", code: loincOf.get(name) }], text: name } : { text: name });

    for (const analyte of work.analytes) {
      const typed = input.values[analyte.name]?.trim();
      if (!typed) continue;
      const range = rangeOf(analyte, gender);
      const flag = flagOf(analyte, gender, typed);
      const value = analyte.kind === "number" ? { valueQuantity: { value: Number(typed), ...(analyte.unit && { unit: analyte.unit }) } } : { valueString: typed };
      // How it was measured comes from the definition.
      const method = analyte.method ? { method: { text: analyte.method } } : {};
      const body = {
        ...value,
        ...method,
        ...(flag && { interpretation: [{ text: FLAG_TEXT[flag] }] }),
        ...(range && (range.low !== null || range.high !== null) && {
          referenceRange: [{ ...(range.low !== null && { low: { value: range.low } }), ...(range.high !== null && { high: { value: range.high } }) }],
        }),
      };
      save(analyte.name, body, { ...body, interpretation: flag ? [{ text: FLAG_TEXT[flag] }] : null, effectiveDateTime: common.effectiveDateTime, issued: at });
    }
    if (input.remark) save(REMARK_NAME, { valueString: input.remark }, { valueString: input.remark, issued: at });
    await inGroups(writes);
  }

  async release(actor: Actor, work: LabWork, input: ReleaseReportInput): Promise<void> {
    const performer = await findPerformer(this.gateway, actor);
    const observations = await this.gateway.execute(searchResults(work.order.id), actor);
    const result = observations.searchFhirObservations.observations.map((node) => ({ reference: `Observation/${node.id}` }));
    const status = input.final ? "final" : "preliminary";
    const issued = instant();
    if (work.report) {
      // The sample is linked on every release too (it is already there on a report made by this code; this covers any other).
      await this.gateway.execute(
        updateReport(work.report.id, {
          status,
          issued,
          result,
          performer: [performer],
          conclusion: input.conclusion || null,
          ...(work.sample && { specimen: [{ reference: `Specimen/${work.sample.id}` }] }),
          ...(work.scan && { imagingStudy: [{ reference: `ImagingStudy/${work.scan.id}` }] }),
        }),
        actor,
        WRITE,
      );
    } else {
      await this.gateway.execute(
        createReport({
          resourceType: "DiagnosticReport",
          identifier: [{ system: REPORT_SYSTEM, value: work.order.id }],
          status,
          category: [
            work.discipline === "radiology"
              ? { coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0074", code: "RAD", display: "Radiology" }], text: "Radiology" }
              : { coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0074", code: "LAB", display: "Laboratory" }], text: "Laboratory" },
          ],
          code: work.definition
            ? { coding: [{ system: "http://loinc.org", code: work.definition.code, ...(work.definition.officialName && { display: work.definition.officialName }) }], text: work.order.test }
            : { text: work.order.test },
          subject: { reference: `Patient/${work.order.patient.id}` },
          basedOn: [{ reference: `ServiceRequest/${work.order.id}` }],
          ...(work.sample && { specimen: [{ reference: `Specimen/${work.sample.id}` }] }),
          ...(work.scan && { imagingStudy: [{ reference: `ImagingStudy/${work.scan.id}` }] }),
          result,
          performer: [performer],
          effectiveDateTime: work.scan?.startedAt || work.sample?.collectedAt || issued,
          issued,
          ...(input.conclusion && { conclusion: input.conclusion }),
        }),
        actor,
        WRITE,
      );
    }
    if (input.final) {
      if (work.order.response) await this.gateway.execute(updateTaskStatus(work.order.response.taskId, "completed"), actor, WRITE);
      await this.gateway.execute(updateRequestStatus(work.order.id, "completed"), actor, WRITE);
    }
  }

  async resources(actor: Actor, orderId: string): Promise<LabReportResources> {
    const found = await this.gateway.execute(loadReportResources(orderId, { report: `${REPORT_SYSTEM}|${orderId}`, specimen: `${SPECIMEN_SYSTEM}|${orderId}`, study: `${STUDY_SYSTEM}|${orderId}` }), actor);
    return {
      report: found.report.diagnosticReports[0] ?? null,
      specimen: found.specimen.specimens[0] ?? null,
      study: found.study.imagingStudies[0] ?? null,
      request: found.request ?? null,
      task: found.task.tasks[0] ?? null,
      observations: found.results.observations,
    };
  }
}
