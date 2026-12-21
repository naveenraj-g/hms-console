import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { practitioner } from "../../di";

export async function getVisitLifestyleController(appointmentId: string) {
  return practitioner("GetVisitLifestyle")(await getActor(), appointmentId);
}

const habitOf = (observation: Record<string, unknown>): string => ((observation.code as { text?: string } | undefined)?.text ?? "Observation");

/** One entry for the quick view's `{ entity, fhir, related }`: the first Observation is the main one, the others are its tabs. */
export async function viewVisitEntryController(appointmentId: string, entryId: string) {
  const { entry, observations } = await practitioner("ViewVisitEntry")(await getActor(), appointmentId, entryId);
  const [first = {}, ...others] = observations;
  return { entity: entry, fhir: first, fhirTitle: habitOf(first), related: others.map((fhir) => ({ title: habitOf(fhir), fhir })) };
}
