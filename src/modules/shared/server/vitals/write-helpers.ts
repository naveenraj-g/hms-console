import "server-only";

import type { Actor } from "@/modules/shared/entities/auth/actor";
import { AppError, ConflictError, ForbiddenError } from "@/modules/shared/server/errors";
import { humanName } from "@/modules/shared/server/fhir/fhir-json";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { participantId, readVisitAppointment, type VisitAppointmentNode } from "@/modules/shared/server/encounters/visit-encounter";
import { findMyPractitionerId, findPractitionerRoleIds } from "./vitals.documents";

/** What the nurse's writes (vitals and lifestyle) have in common. */

/** The FHIR server validates every write, which can take a while: more than the default 15 seconds. */
export const WRITE = { timeoutMs: 60_000 };

// The appointment states a visit can be in while a nurse records something.
const OPEN_STATES = new Set(["booked", "arrived", "fulfilled"]);

/**
 * Runs the writes a few at a time. The FHIR server validates every write, and when a whole set (up to a dozen Observations)
 * arrives at once each one waits for the others, so the slowest passes the gateway's time limit although the server is fine.
 * A group is awaited completely (so none is left running behind an error); the first failure is thrown and later groups are
 * not started.
 */
const AT_A_TIME = 3;
export async function inGroups(writes: (() => Promise<unknown>)[]): Promise<void> {
  for (let start = 0; start < writes.length; start += AT_A_TIME) {
    const results = await Promise.allSettled(writes.slice(start, start + AT_A_TIME).map((write) => write()));
    for (const result of results) if (result.status === "rejected") throw result.reason;
  }
}

export const instant = (): string => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
export const newSetId = (): string => crypto.randomUUID().replaceAll("-", "").slice(0, 12);

/** The appointment and its patient, when it is one a nurse can record for. */
export async function openVisit(gateway: GraphQLClient, actor: Actor, appointmentId: string): Promise<{ appointment: VisitAppointmentNode; patientId: string }> {
  const appointment = await readVisitAppointment(gateway, actor, appointmentId);
  if (!OPEN_STATES.has(appointment.status)) throw new ConflictError("This appointment is not open (cancelled, or not arrived yet)");
  const patientId = participantId(appointment, "Patient");
  if (!patientId) throw new ConflictError("The appointment has no patient");
  return { appointment, patientId };
}

export function assertNotFinished(status: string | undefined, what: string): void {
  if (status === "finished") throw new ConflictError(`The visit is completed: the ${what} can no longer be changed`);
}

/**
 * Who is named on what is recorded: the nurse's PractitionerRole when she has one, otherwise her Practitioner, with her name
 * saved as `display`. Nothing is saved without one: an account that is not linked to a Practitioner is refused (the pages show
 * a notice first; this is the check that cannot be skipped), and a failed lookup stops the save.
 */
export async function findPerformer(gateway: GraphQLClient, actor: Actor): Promise<{ reference: string; display?: string }> {
  const mine = await gateway.execute(findMyPractitionerId(), actor);
  const practitioner = mine.searchMyFhirPractitioners.practitioners[0];
  if (!practitioner) throw new ForbiddenError("Your account is not linked to a practitioner record");
  const display = humanName(practitioner.name) || undefined;
  try {
    const roles = await gateway.execute(findPractitionerRoleIds(practitioner.id), actor);
    const roleId = roles.searchFhirPractitionerRoles.practitionerRoles[0]?.id;
    if (roleId) return { reference: `PractitionerRole/${roleId}`, display };
  } catch (error) {
    // No permission to read roles (or the read failed): fall back to the Practitioner.
    if (!(error instanceof AppError)) throw error;
  }
  return { reference: `Practitioner/${practitioner.id}`, display };
}

export const sameValues = (a: Record<string, number | string>, b: Record<string, number | string>): boolean => {
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((key) => a[key] === b[key]);
};
