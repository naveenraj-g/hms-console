import type { Actor } from "@/modules/shared/entities/auth/actor";
import { AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/modules/shared/server/errors";
import { humanName } from "@/modules/shared/server/fhir/fhir-json";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { ensureVisitEncounter, findVisitEncounter, participantId, readVisitAppointment, type VisitAppointmentNode } from "@/modules/shared/server/encounters/visit-encounter";
import { createObservation, findMyPractitionerId, findPractitionerRoleIds, searchVitalObservations, updateObservation } from "@/modules/shared/server/vitals/vitals.documents";
import { isVital, keyOf, newObservation, numbersOf, readNumbers, readingOf, valueBody, wanted, type Numbers } from "@/modules/shared/server/vitals/vitals.mapping";
import { readVisitReading, readVisitVitals } from "@/modules/shared/server/vitals/vitals.reader";
import type { VitalValues, Vitals } from "../../../entities/vitals";
import type { ReadingView, VitalsService } from "../../domain/vitals.service";

// The FHIR server validates every write, which can take a while: more than the default 15 seconds.
const WRITE = { timeoutMs: 60_000 };

// The appointment states a visit can be in while vitals are taken.
const OPEN_STATES = new Set(["booked", "arrived", "fulfilled"]);

/**
 * Runs the writes a few at a time. The FHIR server validates every write, and when a whole reading (up to ten Observations)
 * arrives at once each one waits for the others, so the slowest passes the gateway's 10 second limit although the server
 * is fine. A group is awaited completely (so none is left running behind an error); the first failure is thrown and later
 * groups are not started.
 */
const AT_A_TIME = 3;
async function inGroups(writes: (() => Promise<unknown>)[]): Promise<void> {
  for (let start = 0; start < writes.length; start += AT_A_TIME) {
    const results = await Promise.allSettled(writes.slice(start, start + AT_A_TIME).map((write) => write()));
    for (const result of results) if (result.status === "rejected") throw result.reason;
  }
}

const instant = (): string => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
const newReadingId = (): string => crypto.randomUUID().replaceAll("-", "").slice(0, 12);

/**
 * The nurse's vital signs for one outpatient visit, written to the patient record through the gateway with her own token
 * (so the FHIR server applies her permissions). The first reading starts the visit's Encounter; the doctor's accept (HMS
 * server) finds and finishes it.
 */
export class VitalsGraphqlService implements VitalsService {
  constructor(private readonly gateway: GraphQLClient) {}

  get(actor: Actor, appointmentId: string): Promise<Vitals> {
    return readVisitVitals(this.gateway, actor, appointmentId);
  }

  view(actor: Actor, appointmentId: string, readingId: string): Promise<ReadingView> {
    return readVisitReading(this.gateway, actor, appointmentId, readingId);
  }

  async add(actor: Actor, appointmentId: string, values: VitalValues, takenAt: string | null): Promise<void> {
    const numbers = numbersOf(values);
    if (Object.keys(numbers).length === 0) throw new ValidationError("Enter at least one measurement");
    // First, before anything is written (the first reading starts the visit's Encounter): an unlinked account stops here.
    const performer = await this.performer(actor);
    const { appointment, patientId } = await this.openVisit(actor, appointmentId);

    const now = instant();
    const encounter = await ensureVisitEncounter(this.gateway, actor, appointment, patientId);
    this.assertNotFinished(encounter.status);
    const encounterId = encounter.id;
    const readingId = newReadingId();
    await inGroups(
      Object.entries(wanted(numbers)).map(([key, group]) => () =>
        this.gateway.execute(createObservation(newObservation({ key, group, readingId, appointmentId, patientId, encounterId, takenAt: takenAt ?? now, performer })), actor, WRITE),
      ),
    );
  }

  async edit(actor: Actor, appointmentId: string, readingId: string, values: VitalValues, newTime: string | null): Promise<void> {
    const numbers = numbersOf(values);
    const { patientId } = await this.openVisit(actor, appointmentId);

    const encounter = await findVisitEncounter(this.gateway, actor, appointmentId);
    if (!encounter) throw new NotFoundError("No such reading");
    this.assertNotFinished(encounter.status);
    const found = await this.gateway.execute(searchVitalObservations(encounter.id), actor);
    const mine = found.searchFhirObservations.observations.filter((observation) => isVital(observation) && readingOf(observation) === readingId);
    if (mine.length === 0) throw new NotFoundError("No such reading");

    // The reading keeps the time it was taken unless the nurse changed it (the minute is what she sees, so seconds do not count);
    // a measurement added later is stamped with the reading's time too.
    const oldTime = mine.map((observation) => observation.effectiveDateTime ?? "").sort()[0] || instant();
    const moved = newTime !== null && newTime.slice(0, 16) !== oldTime.slice(0, 16);
    const takenAt = moved ? newTime : oldTime;
    const have = new Map(mine.map((observation) => [keyOf(observation), observation]));
    const performer = await this.performer(actor);
    const writes: (() => Promise<unknown>)[] = [];
    const want = wanted(numbers);
    for (const [key, group] of Object.entries(want)) {
      const current = have.get(key);
      if (!current) {
        writes.push(() => this.gateway.execute(createObservation(newObservation({ key, group, readingId, appointmentId, patientId, encounterId: encounter.id, takenAt, performer })), actor, WRITE));
      } else {
        const patch: Record<string, unknown> = sameNumbers(readNumbers(current), group) ? {} : valueBody(key, group);
        if (moved) patch.effectiveDateTime = takenAt;
        if (Object.keys(patch).length > 0) writes.push(() => this.gateway.execute(updateObservation(current.id, patch), actor, WRITE));
      }
    }
    for (const [key, current] of have) {
      // Cleared: kept on record, marked as a mistake.
      if (key && !(key in want)) writes.push(() => this.gateway.execute(updateObservation(current.id, { status: "entered-in-error" }), actor, WRITE));
    }
    await inGroups(writes);
  }

  /** The appointment and its patient, when it is one a nurse can record vitals for. */
  private async openVisit(actor: Actor, appointmentId: string): Promise<{ appointment: VisitAppointmentNode; patientId: string }> {
    const appointment = await readVisitAppointment(this.gateway, actor, appointmentId);
    if (!OPEN_STATES.has(appointment.status)) throw new ConflictError("This appointment is not open (cancelled, or not arrived yet)");
    const patientId = participantId(appointment, "Patient");
    if (!patientId) throw new ConflictError("The appointment has no patient");
    return { appointment, patientId };
  }

  private assertNotFinished(status: string | undefined): void {
    if (status === "finished") throw new ConflictError("The visit is completed: the vitals can no longer be changed");
  }

  /**
   * Who is named on the reading: the nurse's PractitionerRole (works here, as a nurse) when she has one, otherwise her
   * Practitioner. A reading is never saved without one: an account that is not linked to a Practitioner is refused (the
   * pages show a notice first; this is the check that cannot be skipped), and a failed lookup stops the save instead of
   * saving a reading nobody took.
   */
  private async performer(actor: Actor): Promise<{ reference: string; display?: string }> {
    const mine = await this.gateway.execute(findMyPractitionerId(), actor);
    const practitioner = mine.searchMyFhirPractitioners.practitioners[0];
    if (!practitioner) throw new ForbiddenError("Your account is not linked to a practitioner record");
    const practitionerId = practitioner.id;
    // Her name is saved with the reference (`display`), so a reading always says who took it without looking her up again.
    const display = humanName(practitioner.name) || undefined;
    try {
      const roles = await this.gateway.execute(findPractitionerRoleIds(practitionerId), actor);
      const roleId = roles.searchFhirPractitionerRoles.practitionerRoles[0]?.id;
      if (roleId) return { reference: `PractitionerRole/${roleId}`, display };
    } catch (error) {
      // No permission to read roles (or the read failed): fall back to the Practitioner.
      if (!(error instanceof AppError)) throw error;
    }
    return { reference: `Practitioner/${practitionerId}`, display };
  }
}

const sameNumbers = (a: Numbers, b: Numbers): boolean => {
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((key) => a[key] === b[key]);
};
