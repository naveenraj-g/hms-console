import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError } from "@/modules/shared/server/errors";
import { isFhirId, type DispenseInput, type PrepareInput, type Prescription } from "../../../entities/pharmacy";
import type { PrescriptionsService } from "../../domain/prescriptions.service";

/** One patient's active prescriptions, each with its payment and what the pharmacist decided. */
export const listPatientPrescriptionsUseCase =
  (service: PrescriptionsService) =>
  async (actor: Actor, patientId: string): Promise<Prescription[]> => {
    if (!isFhirId(patientId)) throw new NotFoundError("This patient was not found");
    return service.listForPatient(actor, patientId);
  };

async function find(service: PrescriptionsService, actor: Actor, patientId: string, requestId: string): Promise<Prescription> {
  const prescription = (await service.listForPatient(actor, patientId)).find((item) => item.id === requestId);
  if (!prescription) throw new NotFoundError("This prescription is no longer active");
  return prescription;
}

/**
 * The pharmacist decides: the quantity to give (billing then charges exactly this), or hold, or decline. The decision can be
 * changed until the billing desk puts it on a bill; after that the quantity is locked (the cashier removes the charge first).
 * The state is read again here, never taken from the browser.
 */
export const preparePrescriptionUseCase =
  (service: PrescriptionsService) =>
  async (actor: Actor, input: PrepareInput): Promise<void> => {
    const prescription = await find(service, actor, input.patientId, input.requestId);
    if (prescription.dispense?.status === "completed") throw new ConflictError("This medicine was already handed over");
    if (prescription.payment !== "not-billed") throw new ConflictError("This medicine is already on a bill: ask the billing desk to remove the charge before changing it");
    await service.prepare(actor, input.patientId, prescription, { outcome: input.outcome, quantity: input.quantity ?? 0, reason: input.reason });
  };

/**
 * Hands a prepared prescription over. Strict prepay: only when it is paid (the billing desk's invoice is `balanced`), only once,
 * and only the quantity the pharmacist prepared (which is what was billed).
 */
export const dispensePrescriptionUseCase =
  (service: PrescriptionsService) =>
  async (actor: Actor, input: DispenseInput): Promise<void> => {
    const prescription = await find(service, actor, input.patientId, input.requestId);
    const dispense = prescription.dispense;
    if (dispense?.status === "completed") throw new ConflictError("This medicine was already handed over");
    if (dispense?.status !== "preparation") throw new ConflictError("Prepare the medicine first: say how many units can be given");
    if (prescription.payment !== "paid") throw new ConflictError("This medicine is not paid yet: hand it over after the payment");
    if (!(dispense.quantity > 0) || prescription.quantity !== dispense.quantity) throw new ConflictError("The bill does not match the prepared quantity");
    await service.handOver(actor, prescription);
  };

export type ListPatientPrescriptions = ReturnType<typeof listPatientPrescriptionsUseCase>;
export type PreparePrescription = ReturnType<typeof preparePrescriptionUseCase>;
export type DispensePrescription = ReturnType<typeof dispensePrescriptionUseCase>;
