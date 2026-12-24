import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError } from "@/modules/shared/server/errors";
import type { RespondToOrderInput } from "../../../entities/lab-order";
import type { LabOrdersService } from "../../domain/orders.service";

/** Accept or decline one order. An order is answered once (by either desk: Pathology answers its own, Radiology the imaging ones). */
export const respondToOrderUseCase =
  (service: LabOrdersService) =>
  async (actor: Actor, input: RespondToOrderInput): Promise<void> => {
    const order = await service.find(actor, input.requestId);
    if (!order) throw new NotFoundError("This order is no longer active");
    if (order.response) throw new ConflictError("The laboratory has already answered this order");
    // Strict prepay: an order is accepted only when it is paid (declining is always possible).
    if (input.decision === "accepted" && order.payment !== "paid") throw new ConflictError("This order is not paid yet: accept it after the payment");
    await service.respond(actor, order, input);
  };

export type RespondToOrder = ReturnType<typeof respondToOrderUseCase>;
