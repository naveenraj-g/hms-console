import "server-only";

import { unstable_rethrow } from "next/navigation";

import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Lifestyle, LifestyleEntry } from "@/modules/shared/entities/lifestyle";
import { findVisitEncounter, participantId, readVisitAppointment } from "@/modules/shared/server/encounters/visit-encounter";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { observationJson } from "@/modules/shared/server/vitals/vitals.mapping";
import { searchLifestyleObservations, searchPatientLifestyle } from "./lifestyle.documents";
import { entriesOf, entryOf, isHabit } from "./lifestyle.mapping";

/** The patient's newest lifestyle entry from another visit, or null; a failure only means nothing to show (see the vitals reader). */
async function lastEntryOfPatient(gateway: GraphQLClient, actor: Actor, appointmentId: string): Promise<LifestyleEntry | null> {
  try {
    const patientId = participantId(await readVisitAppointment(gateway, actor, appointmentId), "Patient");
    if (!patientId) return null;
    const found = await gateway.execute(searchPatientLifestyle(patientId), actor);
    return entriesOf(found.searchFhirObservations.observations.filter(isHabit))[0] ?? null;
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/**
 * Every lifestyle entry of an appointment, newest first. Needs `encounter:read` and `observation:read`. With `withLastVisit`, a visit
 * with no entry also gets the patient's newest entry from an earlier visit (the doctor's screen only).
 */
export async function readVisitLifestyle(gateway: GraphQLClient, actor: Actor, appointmentId: string, options: { withLastVisit?: boolean } = {}): Promise<Lifestyle> {
  const encounter = await findVisitEncounter(gateway, actor, appointmentId);
  const observations = encounter ? (await gateway.execute(searchLifestyleObservations(encounter.id), actor)).searchFhirObservations.observations : [];
  const entries = entriesOf(observations.filter(isHabit));
  return {
    encounterId: encounter?.id ?? null,
    entries,
    locked: encounter?.status === "finished",
    ...(options.withLastVisit && entries.length === 0 && { lastVisit: await lastEntryOfPatient(gateway, actor, appointmentId) }),
  };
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
