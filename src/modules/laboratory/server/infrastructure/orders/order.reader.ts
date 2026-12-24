import type { Actor } from "@/modules/shared/entities/auth/actor";
import { logger } from "@/modules/shared/server/logging";
import { unstable_rethrow } from "next/navigation";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { CHARGE_SYSTEM, type LabOrder, type PaymentState } from "../../../entities/lab-order";
import { searchPaymentFor, searchRequests, searchTasksFor, type TaskNode } from "./order.documents";
import { toOrders } from "./order.mapper";

/**
 * The payment state of each order, from its patient's charges and invoices (the billing desk's records): no charge is
 * `not-billed`; a charge that is not billed yet, or billed on an invoice that is not paid, is `awaiting`; billed on a paid
 * invoice is `paid`. When the records cannot be read the state is `unknown` (logged), which the desk treats as not paid.
 */
async function withPayment(gateway: GraphQLClient, actor: Actor, orders: LabOrder[]): Promise<LabOrder[]> {
  const patientIds = [...new Set(orders.map((order) => order.patient.id))];
  if (patientIds.length === 0) return orders;
  try {
    const found = await gateway.execute(searchPaymentFor(patientIds), actor);
    const stateOf = (order: LabOrder): PaymentState => {
      const index = patientIds.indexOf(order.patient.id);
      const charge = found[`c${index}`]?.chargeItems?.find(
        (item) => item.identifier?.some((id) => id.system === CHARGE_SYSTEM && id.value === order.id) && item.status !== "entered-in-error" && item.status !== "aborted",
      );
      if (!charge) return "not-billed";
      if (charge.status !== "billed") return "awaiting";
      const invoice = found[`i${index}`]?.invoices?.find(
        (item) => item.status !== "cancelled" && item.status !== "entered-in-error" && item.lineItem?.some((line) => line.chargeItemReference?.reference === `ChargeItem/${charge.id}`),
      );
      return invoice?.status === "balanced" ? "paid" : "awaiting";
    };
    return orders.map((order) => ({ ...order, payment: stateOf(order) }));
  } catch (error) {
    unstable_rethrow(error);
    logger.warn("Could not read the payment state of the orders", { requestId: actor.requestId, reason: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
    return orders;
  }
}

/**
 * Orders matching the search, each with the laboratory's Task (two reads: the orders with their patients and doctors, then the
 * Tasks). `payment: true` also reads the payment state (one more request); without it the state is `unknown`.
 */
export async function readOrders(
  gateway: GraphQLClient,
  actor: Actor,
  params: { name: string; value: string }[],
  count: number,
  options: { payment?: boolean } = {},
): Promise<{ orders: LabOrder[]; tasks: TaskNode[] }> {
  const data = await gateway.execute(searchRequests(params, count), actor);
  const page = data.searchFhirServiceRequests;
  if (page.serviceRequests.length === 0) return { orders: [], tasks: [] };
  const tasks = (await gateway.execute(searchTasksFor(page.serviceRequests.map((request) => request.id)), actor)).searchFhirTasks.tasks;
  const orders = toOrders(page, tasks);
  return { orders: options.payment ? await withPayment(gateway, actor, orders) : orders, tasks };
}
