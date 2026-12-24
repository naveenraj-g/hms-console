import type { Actor } from "@/modules/shared/entities/auth/actor";
import { isImaging, type LabOrder } from "../../../entities/lab-order";
import type { LabOrdersService } from "../../domain/orders.service";

/** The orders the Pathology desk works on: every category except imaging (those are Radiology's). */
export const listPathologyOrdersUseCase =
  (service: LabOrdersService) =>
  async (actor: Actor): Promise<LabOrder[]> =>
    (await service.listActive(actor)).filter((order) => !isImaging(order.category));

export type ListPathologyOrders = ReturnType<typeof listPathologyOrdersUseCase>;
