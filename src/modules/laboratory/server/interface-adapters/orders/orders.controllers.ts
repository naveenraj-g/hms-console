import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { RespondToOrderInput } from "../../../entities/lab-order";
import { laboratory } from "../../di";

export async function listPathologyOrdersController() {
  return laboratory("ListPathologyOrders")(await getActor());
}

export async function getMeController() {
  return laboratory("GetMe")(await getActor());
}

export async function respondToOrderController(input: RespondToOrderInput) {
  return laboratory("RespondToOrder")(await getActor(), input);
}
