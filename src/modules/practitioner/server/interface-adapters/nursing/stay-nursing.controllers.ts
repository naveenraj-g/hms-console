import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { practitioner } from "../../di";

export async function getStayNursingController(stayId: string, day: string | undefined) {
  return practitioner("GetStayNursing")(await getActor(), stayId, day);
}

export async function getStayMedicinesController(stayId: string, day: string | undefined) {
  return practitioner("GetStayMedicines")(await getActor(), stayId, day);
}

const measurementOf = (observation: Record<string, unknown>): string => (observation.code as { text?: string } | undefined)?.text ?? "Observation";

/** One round for the quick view's `{ entity, fhir, related }`: the first Observation is the main one, the others are its tabs named after their measurement. */
export async function viewStayRoundController(stayId: string, roundId: string, day: string | undefined) {
  const { round, observations } = await practitioner("ViewStayRound")(await getActor(), stayId, roundId, day);
  const [first = {}, ...others] = observations;
  return { entity: round, fhir: first, fhirTitle: measurementOf(first), related: others.map((fhir) => ({ title: measurementOf(fhir), fhir })) };
}
