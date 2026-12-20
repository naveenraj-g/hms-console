import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import { practitioner } from "../../di";

export async function getVisitVitalsController(appointmentId: string) {
  return practitioner("GetVisitVitals")(await getActor(), appointmentId);
}

const measurementOf = (observation: Record<string, unknown>): string => ((observation.code as { text?: string } | undefined)?.text ?? "Observation");

/** One reading for the quick view's `{ entity, fhir, related }`: the first Observation is the main one, the others are its tabs named after their measurement. */
export async function viewVisitReadingController(appointmentId: string, readingId: string) {
  const { reading, observations } = await practitioner("ViewVisitReading")(await getActor(), appointmentId, readingId);
  const [first = {}, ...others] = observations;
  return { entity: reading, fhir: first, fhirTitle: measurementOf(first), related: others.map((fhir) => ({ title: measurementOf(fhir), fhir })) };
}
