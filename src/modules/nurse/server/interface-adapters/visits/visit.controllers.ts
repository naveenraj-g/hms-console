import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { nurse } from "../../di";

export async function listTodaysVisitsController() {
  return nurse("ListTodaysVisits")(await getActor(), new Date());
}

export async function getMeController() {
  return nurse("GetMe")(await getActor());
}

export async function getVisitController(id: string) {
  return nurse("GetVisit")(await getActor(), id);
}
