import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { LabReportResources, LabReportView } from "../../../entities/lab-report-view";
import type { LabWorkService } from "../../domain/work.service";
import { getWorkUseCase } from "./get-work.usecase";

/** One released report, laid out for reading, with the FHIR resources behind it. Only an order that has a report. */
export const viewReportUseCase =
  (service: LabWorkService) =>
  async (actor: Actor, orderId: string): Promise<{ view: LabReportView; resources: LabReportResources }> => {
    const work = await getWorkUseCase(service)(actor, orderId);
    if (!work.report) throw new NotFoundError("No report has been released for this order");
    const resources = await service.resources(actor, orderId);
    const { order, report, sample, scan } = work;
    return {
      view: {
        test: order.test,
        testCode: work.definition?.code ?? order.testCode,
        officialName: work.definition?.officialName ?? "",
        patient: { name: order.patient.name, identifier: order.patient.identifier, gender: order.patient.gender, age: order.patient.age },
        reportNumber: report.id,
        instruction: order.instruction,
        doctor: order.doctor,
        orderedAt: order.orderedAt,
        priority: order.priority,
        reason: order.reason,
        status: report.status,
        issuedAt: report.issuedAt,
        by: report.by,
        conclusion: report.conclusion,
        discipline: work.discipline,
        scan: scan ? { startedAt: scan.startedAt, modality: scan.modality, bodyPart: scan.bodyPart, contrast: scan.contrast, note: scan.note } : null,
        sample: sample ? { id: sample.id, type: sample.type, collectedAt: sample.collectedAt, by: sample.by, volume: sample.volume, container: sample.container, method: sample.method, note: sample.note } : null,
        results: work.results.map((item) => ({ analyte: item.analyte, value: item.value, unit: item.unit, flag: item.flag, range: item.range })),
        remark: work.remark,
      },
      resources,
    };
  };

export type ViewReport = ReturnType<typeof viewReportUseCase>;
