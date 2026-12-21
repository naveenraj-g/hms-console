import "server-only";

import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Lifestyle, LifestyleEntry } from "@/modules/shared/entities/lifestyle";
import { findVisitEncounter } from "@/modules/shared/server/encounters/visit-encounter";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { observationJson } from "@/modules/shared/server/vitals/vitals.mapping";
import { searchLifestyleObservations } from "./lifestyle.documents";
import { entriesOf, entryOf, isHabit } from "./lifestyle.mapping";

/** Every lifestyle entry of an appointment, newest first. Needs `encounter:read` and `observation:read`. */
export async function readVisitLifestyle(gateway: GraphQLClient, actor: Actor, appointmentId: string): Promise<Lifestyle> {
  const encounter = await findVisitEncounter(gateway, actor, appointmentId);
  if (!encounter) return { encounterId: null, entries: [], locked: false };
  const observations = (await gateway.execute(searchLifestyleObservations(encounter.id), actor)).searchFhirObservations.observations;
  return { encounterId: encounter.id, entries: entriesOf(observations.filter(isHabit)), locked: encounter.status === "finished" };
}

/** One entry and the FHIR Observations it is made of, for the quick view. NOT_FOUND when the visit has no such entry. */
export async function readVisitEntry(gateway: GraphQLClient, actor: Actor, appointmentId: string, entryId: string): Promise<{ entry: LifestyleEntry; observations: Record<string, unknown>[] }> {
  const encounter = await findVisitEncounter(gateway, actor, appointmentId);
  if (!encounter) throw new NotFoundError("No such entry");
  const observations = (await gateway.execute(searchLifestyleObservations(encounter.id), actor)).searchFhirObservations.observations;
  const mine = observations.filter((observation) => isHabit(observation) && entryOf(observation) === entryId);
  const [entry] = entriesOf(mine);
  if (!entry) throw new NotFoundError("No such entry");
  return { entry, observations: mine.map(observationJson) };
}
