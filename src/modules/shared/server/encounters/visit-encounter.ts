import "server-only";

import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { createEncounter, getVisitAppointment, searchEncounters, updateVisitAppointment, updateVisitEncounter, type EncounterNode, type VisitAppointmentNode } from "./encounters.documents";

export type { EncounterNode, VisitAppointmentNode };

/**
 * One Encounter per Appointment, whoever gets there first. The nurse's first vitals reading and the doctor's note start
 * both call `ensureVisitEncounter`, so they land on the same one; the HMS server finishes it when the doctor accepts the
 * note (it only uses the id it is given). Written through the gateway with the caller's own token.
 */

// An encounter in one of these states is not the visit (a mistake, or a visit that did not happen).
const NOT_THE_VISIT = new Set(["cancelled", "entered-in-error"]);

/** The Appointment, with its patient and doctor as participants. */
export async function readVisitAppointment(gateway: GraphQLClient, actor: Actor, appointmentId: string): Promise<VisitAppointmentNode> {
  return (await gateway.execute(getVisitAppointment(appointmentId), actor)).getFhirAppointment;
}

/** The id of a participant of the given type (`Patient`, `Practitioner`), if the appointment has one. */
export function participantId(appointment: VisitAppointmentNode, type: string): string | null {
  const found = appointment.participant?.map((participant) => participant.actor?.reference ?? "").find((reference) => reference.startsWith(`${type}/`));
  return found ? found.slice(type.length + 1) : null;
}

/** The appointment's encounter, or null when nobody has started the visit yet. An open one wins over a finished one. */
export async function findVisitEncounter(gateway: GraphQLClient, actor: Actor, appointmentId: string): Promise<EncounterNode | null> {
  const data = await gateway.execute(searchEncounters(appointmentId), actor);
  const live = data.searchFhirEncounters.encounters.filter((encounter) => !NOT_THE_VISIT.has(encounter.status));
  return live.find((encounter) => encounter.status !== "finished") ?? live[0] ?? null;
}

/** The appointment's encounter: found if it exists, started (in progress) if not. */
export async function ensureVisitEncounter(gateway: GraphQLClient, actor: Actor, appointment: VisitAppointmentNode, patientId: string): Promise<EncounterNode> {
  const existing = await findVisitEncounter(gateway, actor, appointment.id);
  if (existing) return existing;
  const created = await gateway.execute(createEncounter(newEncounter(patientId, appointment.id, participantId(appointment, "Practitioner"))), actor, { timeoutMs: 60_000 });
  return created.createFhirEncounter;
}

/**
 * The visit is over (the patient goes on to be admitted): the Encounter is finished, with its end, and the Appointment is
 * fulfilled, with its end. Either one already closed is left as it is.
 */
export async function completeVisit(gateway: GraphQLClient, actor: Actor, appointment: VisitAppointmentNode, encounter: EncounterNode): Promise<void> {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  if (encounter.status !== "finished") {
    await gateway.execute(updateVisitEncounter(encounter.id, { status: "finished", period: { start: encounter.period?.start ?? now, end: now } }), actor, { timeoutMs: 60_000 });
  }
  if (appointment.status !== "fulfilled") {
    await gateway.execute(updateVisitAppointment(appointment.id, { status: "fulfilled", end: now }), actor, { timeoutMs: 60_000 });
  }
}

/** An ambulatory Encounter, in progress, for the visit (class AMB; the doctor is the practitioner of the appointment). */
function newEncounter(patientId: string, appointmentId: string, practitionerId: string | null): Record<string, unknown> {
  return {
    resourceType: "Encounter",
    status: "in-progress",
    class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "AMB", display: "ambulatory" },
    subject: { reference: `Patient/${patientId}` },
    appointment: [{ reference: `Appointment/${appointmentId}` }],
    period: { start: new Date().toISOString().replace(/\.\d{3}Z$/, "Z") },
    ...(practitionerId ? { participant: [{ individual: { reference: `Practitioner/${practitionerId}` } }] } : {}),
  };
}
