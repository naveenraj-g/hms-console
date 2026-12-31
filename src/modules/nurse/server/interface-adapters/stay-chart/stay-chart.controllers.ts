import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { SaveRoundInput } from "../../../entities/stay-chart";
import { nurse } from "../../di";

/** The patients in a bed and the time they were read at (so the "last round" colours agree with what was just read). */
export async function listWardController() {
  return { stays: await nurse("ListWard")(await getActor()), now: Date.now() };
}

export async function getStayController(stayId: string) {
  return nurse("GetStay")(await getActor(), stayId);
}

export async function getStayChartController(stayId: string, day: string | undefined) {
  return nurse("GetStayChart")(await getActor(), stayId, day);
}

const measurementOf = (observation: Record<string, unknown>): string => (observation.code as { text?: string } | undefined)?.text ?? "Observation";

/** One round for the quick view's `{ entity, fhir, related }`: the first Observation is the main one, the others are its tabs named after their measurement. */
export async function viewRoundController(stayId: string, roundId: string, day: string | undefined) {
  const { round, observations } = await nurse("ViewRound")(await getActor(), stayId, roundId, day);
  const [first = {}, ...others] = observations;
  return { entity: round, fhir: first, fhirTitle: measurementOf(first), related: others.map((fhir) => ({ title: measurementOf(fhir), fhir })) };
}

export async function saveRoundController(input: SaveRoundInput) {
  return nurse("SaveRound")(await getActor(), input);
}
