import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { isImaging, type LabOrder } from "../../../entities/lab-order";
import type { LabOrdersService } from "../../domain/orders.service";

/** One patient's orders at one desk: Radiology gets the imaging ones, Pathology everything else. All statuses, so the tabs can sort them. */
export const listPatientOrdersUseCase =
  (service: LabOrdersService) =>
  async (actor: Actor, patientId: string, discipline: Discipline): Promise<LabOrder[]> =>
    (await service.listForPatient(actor, patientId)).filter((order) => isImaging(order.category) === (discipline === "radiology"));

export type ListPatientOrders = ReturnType<typeof listPatientOrdersUseCase>;
