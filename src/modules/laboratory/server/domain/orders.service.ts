import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { LabOrder, RespondToOrderInput } from "../../entities/lab-order";

/** What the laboratory needs from the clinic's orders (the "port"); the tenant comes from the actor's token. */
export interface LabOrdersService {
  /** The newest active orders of every category, each with the laboratory's answer when there is one. */
  listActive(actor: Actor): Promise<LabOrder[]>;
  /** Every order of one patient (active and finished, newest first), each with the laboratory's answer when there is one. `ordered` limits it to the orders placed in that range (UTC instants), in the search itself. */
  listForPatient(actor: Actor, patientId: string, ordered?: { from?: string; to?: string }): Promise<LabOrder[]>;
  /** One active order, or null. */
  find(actor: Actor, id: string): Promise<LabOrder | null>;
  /** Records the answer as a Task naming the signed-in technician. */
  respond(actor: Actor, order: LabOrder, input: RespondToOrderInput): Promise<void>;
  /** The Practitioner record the signed-in user is linked to, or null. */
  me(actor: Actor): Promise<{ id: string } | null>;
}
