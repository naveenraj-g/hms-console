import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { RecordDoseInput, WithdrawDoseInput } from "../../../entities/mar";
import { nurse } from "../../di";

export async function getMarController(stayId: string, day: string | undefined) {
  return nurse("GetMar")(await getActor(), stayId, day);
}

export async function recordDoseController(input: RecordDoseInput) {
  return nurse("RecordDose")(await getActor(), input);
}

export async function withdrawDoseController(input: WithdrawDoseInput) {
  return nurse("WithdrawDose")(await getActor(), input);
}
