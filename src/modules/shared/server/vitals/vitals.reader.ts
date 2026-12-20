import "server-only";

import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Vitals, VitalsReading } from "@/modules/shared/entities/vitals";
import { findVisitEncounter } from "@/modules/shared/server/encounters/visit-encounter";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { searchVitalObservations } from "./vitals.documents";
import { isVital, observationJson, readingOf, readingsOf } from "./vitals.mapping";

/** Every reading of an appointment, newest first. Needs `encounter:read` and `observation:read`. */
export async function readVisitVitals(gateway: GraphQLClient, actor: Actor, appointmentId: string): Promise<Vitals> {
  const encounter = await findVisitEncounter(gateway, actor, appointmentId);
  if (!encounter) return { encounterId: null, readings: [], locked: false };
  const observations = (await gateway.execute(searchVitalObservations(encounter.id), actor)).searchFhirObservations.observations;
  return {
    encounterId: encounter.id,
    readings: readingsOf(observations.filter(isVital)),
    locked: encounter.status === "finished",
  };
}

/** One reading and the FHIR Observations it is made of, for the quick view. NOT_FOUND when the visit has no such reading. */
export async function readVisitReading(gateway: GraphQLClient, actor: Actor, appointmentId: string, readingId: string): Promise<{ reading: VitalsReading; observations: Record<string, unknown>[] }> {
  const encounter = await findVisitEncounter(gateway, actor, appointmentId);
  if (!encounter) throw new NotFoundError("No such reading");
  const observations = (await gateway.execute(searchVitalObservations(encounter.id), actor)).searchFhirObservations.observations;
  const mine = observations.filter((observation) => isVital(observation) && readingOf(observation) === readingId);
  const [reading] = readingsOf(mine);
  if (!reading) throw new NotFoundError("No such reading");
  return { reading, observations: mine.map(observationJson) };
}
