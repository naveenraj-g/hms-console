import { unstable_rethrow } from "next/navigation";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { logger } from "@/modules/shared/server/logging";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { findPerformer, instant, WRITE } from "@/modules/shared/server/vitals/write-helpers";
import { DISPENSE_SYSTEM, type Prescription } from "../../../entities/pharmacy";
import type { PrepareDecision, PrescriptionsService } from "../../domain/prescriptions.service";
import { createDispense, getPrescription, searchDispenses, searchPayment, searchPrescriptions, updateDispense, type PaymentNode } from "./prescription.documents";
import { peopleOf, toPrescription } from "./prescription.mapper";

/** The pharmacy's records, through the gateway: prescriptions, the billing desk's charges and invoices (read), and the dispense (written with the pharmacist's own token and name). */
export class PrescriptionsGraphqlService implements PrescriptionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  /** The billing records of the patient; null when they cannot be read (logged), which the desk treats as not paid. */
  private async readPayment(actor: Actor, patientId: string): Promise<PaymentNode | null> {
    try {
      return await this.gateway.execute(searchPayment(patientId), actor);
    } catch (error) {
      unstable_rethrow(error);
      logger.warn("Could not read the payment state of the prescriptions", { requestId: actor.requestId, reason: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
      return null;
    }
  }

  async listForPatient(actor: Actor, patientId: string): Promise<Prescription[]> {
    const [requests, payment, dispenses] = await Promise.all([
      this.gateway.execute(searchPrescriptions(patientId), actor),
      this.readPayment(actor, patientId),
      this.gateway.execute(searchDispenses(patientId), actor),
    ]);
    const page = requests.searchFhirMedicationRequests;
    const people = peopleOf(page.included);
    return page.medicationRequests.map((request) => toPrescription(request, people, payment, dispenses.searchFhirMedicationDispenses.medicationDispenses));
  }

  /** The FHIR fields of a decision: the status, the quantity (none when held or declined) and why. Cleared fields are null, so a changed decision leaves nothing behind. */
  private decisionFields(decision: PrepareDecision, unit: string) {
    const status = decision.outcome === "prepare" ? "preparation" : decision.outcome === "hold" ? "on-hold" : "declined";
    const reason = decision.reason.trim();
    return {
      status,
      quantity: decision.outcome === "prepare" ? { value: decision.quantity, ...(unit && { unit }) } : null,
      // A held or declined dispense gives the reason as its status reason; a prepared one (maybe less than asked) as a note.
      statusReasonCodeableConcept: decision.outcome !== "prepare" && reason ? { text: reason } : null,
      note: decision.outcome === "prepare" && reason ? [{ text: reason }] : null,
    };
  }

  async prepare(actor: Actor, patientId: string, prescription: Prescription, decision: PrepareDecision): Promise<void> {
    const request = (await this.gateway.execute(getPrescription(prescription.id), actor)).getFhirMedicationRequest;
    if (!request) throw new NotFoundError("This prescription is no longer active");
    const fields = this.decisionFields(decision, prescription.dispense?.unit ?? "");
    if (prescription.dispense) {
      // Changing the decision: the same dispense, until the billing desk puts it on a bill.
      await this.gateway.execute(updateDispense(prescription.dispense.id, { ...fields, whenPrepared: instant() }), actor, WRITE);
      return;
    }
    const pharmacist = await findPerformer(this.gateway, actor);
    await this.gateway.execute(
      createDispense({
        resourceType: "MedicationDispense",
        // One dispense per prescription: this identifier is how it is found, and how a second one is refused.
        identifier: [{ system: DISPENSE_SYSTEM, value: prescription.id }],
        status: fields.status,
        medicationCodeableConcept: prescription.coding
          ? { coding: [{ system: prescription.coding.system, code: prescription.coding.code, ...(prescription.coding.display && { display: prescription.coding.display }) }], text: prescription.name }
          : { text: prescription.name },
        subject: { reference: `Patient/${patientId}` },
        ...(prescription.encounterId && { context: { reference: `Encounter/${prescription.encounterId}` } }),
        performer: [{ actor: pharmacist }],
        authorizingPrescription: [{ reference: `MedicationRequest/${prescription.id}` }],
        ...(fields.quantity && { quantity: fields.quantity }),
        ...(fields.statusReasonCodeableConcept && { statusReasonCodeableConcept: fields.statusReasonCodeableConcept }),
        ...(fields.note && { note: fields.note }),
        whenPrepared: instant(),
        ...(prescription.dosage && { dosageInstruction: [{ text: prescription.dosage }] }),
      }),
      actor,
      WRITE,
    );
  }

  async handOver(actor: Actor, prescription: Prescription): Promise<void> {
    if (!prescription.dispense) throw new NotFoundError("This medicine has not been prepared");
    const pharmacist = await findPerformer(this.gateway, actor);
    await this.gateway.execute(
      updateDispense(prescription.dispense.id, {
        status: "completed",
        whenHandedOver: instant(),
        // The unit comes from the bill (the price file's unit); the quantity is the one prepared and billed.
        quantity: { value: prescription.dispense.quantity, ...(prescription.unit && { unit: prescription.unit }) },
        performer: [{ actor: pharmacist }],
      }),
      actor,
      WRITE,
    );
  }
}
