import "server-only";

import type { SetBedStatusInput } from "@/modules/shared/entities/admission";
import { getActor } from "@/modules/shared/server/auth/actor";
import { inpatient } from "../../di";

export async function listBedsController() {
  return inpatient("ListBeds")(await getActor());
}

export async function setBedStatusController(input: SetBedStatusInput) {
  return inpatient("SetBedStatus")(await getActor(), input);
}
