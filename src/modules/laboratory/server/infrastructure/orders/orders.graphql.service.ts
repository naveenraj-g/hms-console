import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { findPerformer, instant, WRITE } from "@/modules/shared/server/vitals/write-helpers";
import { findMyPractitionerId } from "@/modules/shared/server/vitals/vitals.documents";
import type { LabOrder, RespondToOrderInput } from "../../../entities/lab-order";
import type { LabOrdersService } from "../../domain/orders.service";
import { createTask } from "./order.documents";
import { updateRequestStatus } from "../work/work.documents";
import { LAB_TASK_SYSTEM } from "./order.mapper";
import { readOrders } from "./order.reader";

const PAGE = 100;

/** The clinic's orders and the laboratory's answers, from the gateway over GraphQL. */
export class LabOrdersGraphqlService implements LabOrdersService {
  constructor(private readonly gateway: GraphQLClient) {}

  async listActive(actor: Actor): Promise<LabOrder[]> {
    // Finished orders stay on the desk (their own tab), so completed ones are read too; declined ones are revoked and keep their tab.
    return (await readOrders(this.gateway, actor, [{ name: "status", value: "active,completed,revoked" }], PAGE)).orders;
  }

  async listForPatient(actor: Actor, patientId: string, ordered?: { from?: string; to?: string }): Promise<LabOrder[]> {
    // The date range is part of the FHIR search (ServiceRequest.authoredOn), so only the orders in it are read.
    const params = [
      { name: "patient", value: `Patient/${patientId}` },
      { name: "status", value: "active,completed,revoked" },
      ...(ordered?.from ? [{ name: "authored", value: `ge${ordered.from}` }] : []),
      ...(ordered?.to ? [{ name: "authored", value: `le${ordered.to}` }] : []),
    ];
    return (await readOrders(this.gateway, actor, params, PAGE, { payment: true })).orders;
  }

  async find(actor: Actor, id: string): Promise<LabOrder | null> {
    return (await readOrders(this.gateway, actor, [{ name: "_id", value: id }], 1, { payment: true })).orders[0] ?? null;
  }

  async respond(actor: Actor, order: LabOrder, input: RespondToOrderInput): Promise<void> {
    const performer = await findPerformer(this.gateway, actor);
    await this.gateway.execute(
      createTask({
        resourceType: "Task",
        // The identifier names the order, so an answer can be found from it; the use case refuses a second answer.
        identifier: [{ system: LAB_TASK_SYSTEM, value: order.id }],
        status: input.decision,
        intent: "order",
        focus: { reference: `ServiceRequest/${order.id}` },
        owner: performer,
        authoredOn: instant(),
        ...(input.decision === "rejected" && { statusReason: { text: input.reason } }),
      }),
      actor,
      WRITE,
    );
    // A declined order is stopped before it was fulfilled: the doctor's request says so too (the reason stays on the Task).
    if (input.decision === "rejected") await this.gateway.execute(updateRequestStatus(order.id, "revoked"), actor, WRITE);
  }

  async me(actor: Actor): Promise<{ id: string } | null> {
    const data = await this.gateway.execute(findMyPractitionerId(), actor);
    const mine = data.searchMyFhirPractitioners.practitioners[0];
    return mine ? { id: mine.id } : null;
  }
}
