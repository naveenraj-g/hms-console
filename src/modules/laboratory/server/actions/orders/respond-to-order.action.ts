"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { RespondToOrderSchema } from "../../../entities/lab-order";
import { respondToOrderController } from "../../interface-adapters/orders";

/** The laboratory accepts an order, or declines it with the reason (a Task, through the gateway). */
export const respondToOrderAction = permissionAction("task:create")
  .metadata({ name: "laboratory.orders.respond" })
  .inputSchema(RespondToOrderSchema)
  .action(async ({ parsedInput }) => respondToOrderController(parsedInput));
