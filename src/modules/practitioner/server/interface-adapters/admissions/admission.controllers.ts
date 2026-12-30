import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { AdmissionInput } from "@/modules/shared/entities/admission";
import { practitioner } from "../../di";

export async function getOpenAdmissionController(patientId: string) {
  return practitioner("GetOpenAdmission")(await getActor(), patientId);
}

export async function requestAdmissionController(input: AdmissionInput) {
  return practitioner("RequestAdmission")(await getActor(), input);
}
