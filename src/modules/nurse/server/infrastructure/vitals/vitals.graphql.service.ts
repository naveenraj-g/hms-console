import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError, ValidationError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { ensureVisitEncounter, findVisitEncounter } from "@/modules/shared/server/encounters/visit-encounter";
import { createObservation, searchVitalObservations, updateObservation } from "@/modules/shared/server/vitals/vitals.documents";
import { isVital, keyOf, newObservation, numbersOf, readNumbers, readingOf, valueBody, wanted } from "@/modules/shared/server/vitals/vitals.mapping";
import { readVisitReading, readVisitVitals } from "@/modules/shared/server/vitals/vitals.reader";
import { WRITE, assertNotFinished, findPerformer, inGroups, instant, newSetId, openVisit, sameValues } from "@/modules/shared/server/vitals/write-helpers";
import type { VitalValues, Vitals } from "../../../entities/vitals";
import type { ReadingView, VitalsService } from "../../domain/vitals.service";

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
    const performer = await findPerformer(this.gateway, actor);
    const { appointment, patientId } = await openVisit(this.gateway, actor, appointmentId);

    const now = instant();
    const encounter = await ensureVisitEncounter(this.gateway, actor, appointment, patientId);
    assertNotFinished(encounter.status, "vitals");
    const encounterId = encounter.id;
    const readingId = newSetId();
    await inGroups(
      Object.entries(wanted(numbers)).map(([key, group]) => () =>
        this.gateway.execute(createObservation(newObservation({ key, group, readingId, appointmentId, patientId, encounterId, takenAt: takenAt ?? now, performer })), actor, WRITE),
      ),
    );
  }

  async edit(actor: Actor, appointmentId: string, readingId: string, values: VitalValues, newTime: string | null): Promise<void> {
    const numbers = numbersOf(values);
    const { patientId } = await openVisit(this.gateway, actor, appointmentId);

    const encounter = await findVisitEncounter(this.gateway, actor, appointmentId);
    if (!encounter) throw new NotFoundError("No such reading");
    assertNotFinished(encounter.status, "vitals");
    const found = await this.gateway.execute(searchVitalObservations(encounter.id), actor);
    const mine = found.searchFhirObservations.observations.filter((observation) => isVital(observation) && readingOf(observation) === readingId);
    if (mine.length === 0) throw new NotFoundError("No such reading");

    // The reading keeps the time it was taken unless the nurse changed it (the minute is what she sees, so seconds do not count);
    // a measurement added later is stamped with the reading's time too.
    const oldTime = mine.map((observation) => observation.effectiveDateTime ?? "").sort()[0] || instant();
    const moved = newTime !== null && newTime.slice(0, 16) !== oldTime.slice(0, 16);
    const takenAt = moved ? newTime : oldTime;
    const have = new Map(mine.map((observation) => [keyOf(observation), observation]));
    const performer = await findPerformer(this.gateway, actor);
    const writes: (() => Promise<unknown>)[] = [];
    const want = wanted(numbers);
    for (const [key, group] of Object.entries(want)) {
      const current = have.get(key);
      if (!current) {
        writes.push(() => this.gateway.execute(createObservation(newObservation({ key, group, readingId, appointmentId, patientId, encounterId: encounter.id, takenAt, performer })), actor, WRITE));
      } else {
        const patch: Record<string, unknown> = sameValues(readNumbers(current), group) ? {} : valueBody(key, group);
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
}
