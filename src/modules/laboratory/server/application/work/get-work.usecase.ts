import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { isImaging } from "../../../entities/lab-order";
import type { LabWork } from "../../../entities/lab-work";
import type { LabWorkService } from "../../domain/work.service";

/** One order with its sample or scan, values and report. When a desk is named, an order of the other desk is "not found" there. */
export const getWorkUseCase =
  (service: LabWorkService) =>
  async (actor: Actor, orderId: string, discipline?: Discipline): Promise<LabWork> => {
    const work = await service.read(actor, orderId);
    if (!work || (discipline && isImaging(work.order.category) !== (discipline === "radiology"))) throw new NotFoundError("This order was not found");
    return work;
  };

export type GetWork = ReturnType<typeof getWorkUseCase>;
