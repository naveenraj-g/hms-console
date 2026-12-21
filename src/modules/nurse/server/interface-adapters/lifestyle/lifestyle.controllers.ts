import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { SaveLifestyleInput } from "../../../entities/lifestyle";
import { nurse } from "../../di";

export async function getLifestyleController(appointmentId: string) {
  return nurse("GetLifestyle")(await getActor(), appointmentId);
}

/** The patient's newest entry, to pre-fill a new one. */
export async function getLastLifestyleController(appointmentId: string) {
  return nurse("GetLastLifestyle")(await getActor(), appointmentId);
}

const habitOf = (observation: Record<string, unknown>): string => ((observation.code as { text?: string } | undefined)?.text ?? "Observation");

/** One entry for the quick view's `{ entity, fhir, related }`: the first Observation is the main one, the others are its tabs. */
export async function viewEntryController(appointmentId: string, entryId: string) {
  const { entry, observations } = await nurse("ViewEntry")(await getActor(), appointmentId, entryId);
  const [first = {}, ...others] = observations;
  return { entity: entry, fhir: first, fhirTitle: habitOf(first), related: others.map((fhir) => ({ title: habitOf(fhir), fhir })) };
}

export async function saveLifestyleController(input: SaveLifestyleInput) {
  return nurse("SaveLifestyle")(await getActor(), input);
}
