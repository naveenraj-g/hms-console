import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError } from "@/modules/shared/server/errors";
import { isFhirId, type DispenseInput, type Prescription } from "../../../entities/pharmacy";
import type { PrescriptionsService } from "../../domain/prescriptions.service";

/** One patient's active prescriptions, each with its payment and whether it was handed over. */
export const listPatientPrescriptionsUseCase =
  (service: PrescriptionsService) =>
  async (actor: Actor, patientId: string): Promise<Prescription[]> => {
    if (!isFhirId(patientId)) throw new NotFoundError("This patient was not found");
    return service.listForPatient(actor, patientId);
  };

/**
 * Hands a prescription over. Strict prepay: only when it is paid (the billing desk's invoice is `balanced`), only once, and only
 * for the units that were billed. The state is read again here, never taken from the browser.
 */
export const dispensePrescriptionUseCase =
  (service: PrescriptionsService) =>
  async (actor: Actor, input: DispenseInput): Promise<void> => {
    const prescriptions = await service.listForPatient(actor, input.patientId);
    const prescription = prescriptions.find((item) => item.id === input.requestId);
    if (!prescription) throw new NotFoundError("This prescription is no longer active");
    if (prescription.dispensed) throw new ConflictError("This medicine was already handed over");
    if (prescription.payment !== "paid") throw new ConflictError("This medicine is not paid yet: hand it over after the payment");
    if (!(prescription.quantity > 0)) throw new ConflictError("The bill has no number of units for this medicine");
    await service.dispense(actor, input.patientId, prescription);
  };

export type ListPatientPrescriptions = ReturnType<typeof listPatientPrescriptionsUseCase>;
export type DispensePrescription = ReturnType<typeof dispensePrescriptionUseCase>;
