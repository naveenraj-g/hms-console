import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { AdmissionInput } from "@/modules/shared/entities/admission";
import { practitioner } from "../../di";

export async function getOpenAdmissionController(patientId: string) {
  return practitioner("GetOpenAdmission")(await getActor(), patientId);
}

export async function listMyStaysController(doctorId: string) {
  return practitioner("ListMyStays")(await getActor(), doctorId);
}

export async function getMyStayController(doctorId: string, id: string) {
  return practitioner("GetMyStay")(await getActor(), doctorId, id);
}

export async function requestAdmissionController(input: AdmissionInput) {
  return practitioner("RequestAdmission")(await getActor(), input);
}
