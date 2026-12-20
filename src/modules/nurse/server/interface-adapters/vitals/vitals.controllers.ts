import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { SaveVitalsInput } from "../../../entities/vitals";
import { nurse } from "../../di";

export async function getVitalsController(appointmentId: string) {
  return nurse("GetVitals")(await getActor(), appointmentId);
}

const measurementOf = (observation: Record<string, unknown>): string => ((observation.code as { text?: string } | undefined)?.text ?? "Observation");

/** One reading for the quick view's `{ entity, fhir, related }`: the first Observation is the main one, the others are its tabs. */
export async function viewReadingController(appointmentId: string, readingId: string) {
  const { reading, observations } = await nurse("ViewReading")(await getActor(), appointmentId, readingId);
  // Each tab is named after its measurement (the Observation's `code.text`), not "Observation 1, 2, 3".
  const [first = {}, ...others] = observations;
  return { entity: reading, fhir: first, fhirTitle: measurementOf(first), related: others.map((fhir) => ({ title: measurementOf(fhir), fhir })) };
}

export async function saveVitalsController(input: SaveVitalsInput) {
  return nurse("SaveVitals")(await getActor(), input);
}
