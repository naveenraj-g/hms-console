import "server-only";

import { cache } from "react";
import { getActor } from "@/modules/shared/server/auth/actor";
import { practitioner } from "../../di";

/** The signed-in user's practitioner record, read once per request however many parts of a page ask. */
export const getMeController = cache(async () => practitioner("GetMe")(await getActor()));

export async function listMyVisitsController(practitionerId: string) {
  return practitioner("ListMyVisits")(await getActor(), practitionerId, new Date());
}

export async function getMyVisitController(practitionerId: string, id: string) {
  return practitioner("GetMyVisit")(await getActor(), practitionerId, id);
}
