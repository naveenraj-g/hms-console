import "server-only";

import { unstable_rethrow } from "next/navigation";

import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Vitals, VitalsReading } from "@/modules/shared/entities/vitals";
import { findVisitEncounter, participantId, readVisitAppointment } from "@/modules/shared/server/encounters/visit-encounter";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { searchPatientVitals, searchVitalObservations } from "./vitals.documents";
import { isVital, observationJson, readingOf, readingsOf } from "./vitals.mapping";

/**
 * The patient's newest reading from another visit, or null. Only a nicety, so any failure (no permission, the gateway) just
 * means "nothing to show": it must never break the screen it decorates.
 */
async function lastReadingOfPatient(gateway: GraphQLClient, actor: Actor, appointmentId: string): Promise<VitalsReading | null> {
  try {
    const patientId = participantId(await readVisitAppointment(gateway, actor, appointmentId), "Patient");
    if (!patientId) return null;
    const found = await gateway.execute(searchPatientVitals(patientId), actor);
    return readingsOf(found.searchFhirObservations.observations.filter(isVital))[0] ?? null;
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/**
 * Every reading of an appointment, newest first. Needs `encounter:read` and `observation:read`. With `withLastVisit`, a visit that
 * has no reading also gets the patient's newest reading from an earlier visit (the doctor's screen; the nurse's does not ask).
 */
export async function readVisitVitals(gateway: GraphQLClient, actor: Actor, appointmentId: string, options: { withLastVisit?: boolean } = {}): Promise<Vitals> {
  const encounter = await findVisitEncounter(gateway, actor, appointmentId);
  const observations = encounter ? (await gateway.execute(searchVitalObservations(encounter.id), actor)).searchFhirObservations.observations : [];
  const readings = readingsOf(observations.filter(isVital));
  return {
    encounterId: encounter?.id ?? null,
    readings,
    locked: encounter?.status === "finished",
    ...(options.withLastVisit && readings.length === 0 && { lastVisit: await lastReadingOfPatient(gateway, actor, appointmentId) }),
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
