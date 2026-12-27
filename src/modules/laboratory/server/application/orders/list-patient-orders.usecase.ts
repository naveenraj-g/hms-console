import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { matchesList } from "@/modules/shared/entities/table/url-filters";
import { isImaging, type LabOrder } from "../../../entities/lab-order";
import type { LabOrdersService } from "../../domain/orders.service";

/** The filters of the patient's order tables, read by the server from the address. */
export interface PatientOrderFilters {
  /** The orders placed in this range (UTC instants), applied in the FHIR search. */
  ordered?: { from?: string; to?: string };
  /** Payment states to keep (empty keeps all). */
  payment?: string[];
}

/**
 * One patient's orders at one desk: Radiology gets the imaging ones, Pathology everything else. All statuses, so the tabs can
 * sort them. The filters are applied here, on the server: the date range in the search, the payment state on what came back.
 */
export const listPatientOrdersUseCase =
  (service: LabOrdersService) =>
  async (actor: Actor, patientId: string, discipline: Discipline, filters: PatientOrderFilters = {}): Promise<LabOrder[]> =>
    (await service.listForPatient(actor, patientId, filters.ordered))
      .filter((order) => isImaging(order.category) === (discipline === "radiology"))
      .filter((order) => matchesList(order.payment, filters.payment ?? []));

export type ListPatientOrders = ReturnType<typeof listPatientOrdersUseCase>;
