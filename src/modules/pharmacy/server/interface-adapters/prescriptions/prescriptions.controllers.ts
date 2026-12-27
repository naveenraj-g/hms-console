import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { DispenseInput, PrepareInput } from "../../../entities/pharmacy";
import { pharmacy } from "../../di";

/** One patient with their active prescriptions. */
export async function getPatientPrescriptionsController(patientId: string) {
  const actor = await getActor();
  const patient = await pharmacy("GetPharmacyPatient")(actor, patientId);
  return { patient, prescriptions: await pharmacy("ListPatientPrescriptions")(actor, patient.id) };
}

export async function dispensePrescriptionController(input: DispenseInput) {
  return pharmacy("DispensePrescription")(await getActor(), input);
}

export async function preparePrescriptionController(input: PrepareInput) {
  return pharmacy("PreparePrescription")(await getActor(), input);
}
