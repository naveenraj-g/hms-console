import { asList, asRecord, asText, conceptText, humanName, keyOf, patientIdentifier, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import { ageInYears } from "@/modules/shared/entities/datetime";
import type { LabOrder, LabResponse } from "../../../entities/lab-order";
import type { RequestNode, RequestPage, TaskNode } from "./order.documents";

export const LAB_TASK_SYSTEM = "urn:hms:lab-order";

const categoryOf = (node: RequestNode): { code: string; text: string } => {
  const first = node.category?.[0];
  const code = first?.coding?.find((coding) => coding.code)?.code ?? "";
  return { code, text: first?.text ?? first?.coding?.[0]?.display ?? "" };
};

/** A Task as the laboratory's answer: accepted or rejected, anything else (a later stage) counts as accepted. */
function toResponse(task: TaskNode): LabResponse {
  return {
    taskId: task.id,
    status: task.status === "rejected" ? "rejected" : "accepted",
    reason: conceptText(task.statusReason),
    by: task.owner?.display ?? "",
    at: task.authoredOn ?? "",
  };
}

/** The patient's age in whole years as text ("" without a birth date). A year-only birth date works too. */
const ageText = (birthDate: string): string => {
  const years = birthDate ? ageInYears(birthDate, new Date()) : null;
  return years === null ? "" : String(years);
};

export function toOrders(page: RequestPage, tasks: TaskNode[]): LabOrder[] {
  const included = new Map(asList(page.included).map((item) => [keyOf(asRecord(item)), asRecord(item) as Raw]));
  const answers = new Map<string, LabResponse>();
  for (const task of tasks) {
    const focus = task.focus?.reference;
    // A rejected answer is final; otherwise the newest wins (the list arrives in no set order, so keep the first seen).
    if (focus && !answers.has(focus)) answers.set(focus, toResponse(task));
  }
  return page.serviceRequests.flatMap((node) => {
    const patientReference = node.subject?.reference;
    if (!patientReference) return [];
    const patient = included.get(patientReference) ?? {};
    const doctor = included.get(node.requester?.reference ?? "") ?? {};
    const patientId = patientReference.split("/")[1] ?? patientReference;
    const test = conceptText(node.code);
    return [
      {
        id: node.id,
        test: test || node.id,
        testCode: node.code?.coding?.find((coding) => coding.system === "http://loinc.org")?.code ?? "",
        category: categoryOf(node),
        priority: node.priority ?? "",
        reason: conceptText(node.reasonCode?.[0]),
        instruction: node.patientInstruction ?? "",
        note: node.note?.map((item) => item.text ?? "").filter(Boolean).join("\n") ?? "",
        orderedAt: node.authoredOn ?? "",
        patient: { id: patientId, name: humanName(patient.name) || patientId, identifier: patientIdentifier(patient), gender: asText(patient.gender), age: ageText(asText(patient.birthDate)) },
        doctor: humanName(doctor.name) || node.requester?.display || asText(asRecord(doctor).id),
        completed: node.status === "completed",
        response: answers.get(`ServiceRequest/${node.id}`) ?? null,
        payment: "unknown",
      },
    ];
  });
}
