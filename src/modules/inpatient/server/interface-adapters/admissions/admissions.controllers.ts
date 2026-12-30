import "server-only";

import type { AdmissionInput, StartAdmissionInput, TransferAdmissionInput } from "@/modules/shared/entities/admission";
import { getActor } from "@/modules/shared/server/auth/actor";
import { inpatient } from "../../di";

export async function listPatientAdmissionsController(patientId: string) {
  return inpatient("ListPatientAdmissions")(await getActor(), patientId);
}

export async function listPlannedAdmissionsController() {
  return inpatient("ListPlannedAdmissions")(await getActor());
}

export async function viewAdmissionController(id: string) {
  return inpatient("ViewAdmission")(await getActor(), id);
}

export async function listInHospitalController() {
  return inpatient("ListInHospital")(await getActor());
}

export async function createAdmissionController(input: AdmissionInput) {
  return inpatient("CreateAdmission")(await getActor(), input);
}

export async function startAdmissionController(input: StartAdmissionInput) {
  return inpatient("StartAdmission")(await getActor(), input);
}

export async function transferAdmissionController(input: TransferAdmissionInput) {
  return inpatient("TransferAdmission")(await getActor(), input);
}

export async function cancelAdmissionController(encounterId: string) {
  return inpatient("CancelAdmission")(await getActor(), encounterId);
}

export async function dischargeAdmissionController(encounterId: string) {
  return inpatient("DischargeAdmission")(await getActor(), encounterId);
}
