import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError, ValidationError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { ensureVisitEncounter, findVisitEncounter } from "@/modules/shared/server/encounters/visit-encounter";
import { createObservation, updateObservation } from "@/modules/shared/server/vitals/vitals.documents";
import { WRITE, assertNotFinished, findPerformer, inGroups, instant, newSetId, openVisit, sameValues } from "@/modules/shared/server/vitals/write-helpers";
import { searchLifestyleObservations, searchPatientLifestyle } from "@/modules/shared/server/lifestyle/lifestyle.documents";
import { entriesOf, entryOf, habitBody, habitKeyOf, habitsOf, isHabit, newHabitObservation, readHabit } from "@/modules/shared/server/lifestyle/lifestyle.mapping";
import { readVisitEntry, readVisitLifestyle } from "@/modules/shared/server/lifestyle/lifestyle.reader";
import type { Lifestyle, LifestyleValues } from "../../../entities/lifestyle";
import type { EntryView, LifestyleService } from "../../domain/lifestyle.service";

/**
 * The nurse's lifestyle entries for one outpatient visit, written through the gateway with her own token, the same way as
 * the vitals: one Observation per habit (category social-history), tied together by an identifier, the nurse as performer.
 */
export class LifestyleGraphqlService implements LifestyleService {
  constructor(private readonly gateway: GraphQLClient) {}

  get(actor: Actor, appointmentId: string): Promise<Lifestyle> {
    return readVisitLifestyle(this.gateway, actor, appointmentId);
  }

  view(actor: Actor, appointmentId: string, entryId: string): Promise<EntryView> {
    return readVisitEntry(this.gateway, actor, appointmentId, entryId).then(({ entry, observations }) => ({ entry, observations }));
  }

  async last(actor: Actor, appointmentId: string): Promise<LifestyleValues | null> {
    const { patientId } = await openVisit(this.gateway, actor, appointmentId);
    const found = await this.gateway.execute(searchPatientLifestyle(patientId), actor);
    return entriesOf(found.searchFhirObservations.observations.filter(isHabit))[0]?.values ?? null;
  }

  async add(actor: Actor, appointmentId: string, values: LifestyleValues, takenAt: string | null): Promise<void> {
    const habits = habitsOf(values);
    if (Object.keys(habits).length === 0) throw new ValidationError("Enter at least one habit");
    // First, before anything is written: an unlinked account stops here.
    const performer = await findPerformer(this.gateway, actor);
    const { appointment, patientId } = await openVisit(this.gateway, actor, appointmentId);

    const now = instant();
    const encounter = await ensureVisitEncounter(this.gateway, actor, appointment, patientId);
    assertNotFinished(encounter.status, "lifestyle");
    const entryId = newSetId();
    await inGroups(
      Object.keys(habits).map((key) => () =>
        this.gateway.execute(createObservation(newHabitObservation({ key, habits: { [key]: habits[key] }, entryId, appointmentId, patientId, encounterId: encounter.id, takenAt: takenAt ?? now, performer })), actor, WRITE),
      ),
    );
  }

  async edit(actor: Actor, appointmentId: string, entryId: string, values: LifestyleValues, newTime: string | null): Promise<void> {
    const habits = habitsOf(values);
    const { patientId } = await openVisit(this.gateway, actor, appointmentId);

    const encounter = await findVisitEncounter(this.gateway, actor, appointmentId);
    if (!encounter) throw new NotFoundError("No such entry");
    assertNotFinished(encounter.status, "lifestyle");
    const found = await this.gateway.execute(searchLifestyleObservations(encounter.id), actor);
    const mine = found.searchFhirObservations.observations.filter((observation) => isHabit(observation) && entryOf(observation) === entryId);
    if (mine.length === 0) throw new NotFoundError("No such entry");

    const oldTime = mine.map((observation) => observation.effectiveDateTime ?? "").sort()[0] || instant();
    const moved = newTime !== null && newTime.slice(0, 16) !== oldTime.slice(0, 16);
    const takenAt = moved ? newTime : oldTime;
    const have = new Map(mine.map((observation) => [habitKeyOf(observation), observation]));
    const performer = await findPerformer(this.gateway, actor);
    const writes: (() => Promise<unknown>)[] = [];
    for (const key of Object.keys(habits)) {
      const group = { [key]: habits[key] };
      const current = have.get(key);
      if (!current) {
        writes.push(() => this.gateway.execute(createObservation(newHabitObservation({ key, habits: group, entryId, appointmentId, patientId, encounterId: encounter.id, takenAt, performer })), actor, WRITE));
      } else {
        const patch: Record<string, unknown> = sameValues(readHabit(current), group) ? {} : habitBody(key, group);
        if (moved) patch.effectiveDateTime = takenAt;
        if (Object.keys(patch).length > 0) writes.push(() => this.gateway.execute(updateObservation(current.id, patch), actor, WRITE));
      }
    }
    for (const [key, current] of have) {
      // Cleared: kept on record, marked as a mistake.
      if (key && !(key in habits)) writes.push(() => this.gateway.execute(updateObservation(current.id, { status: "entered-in-error" }), actor, WRITE));
    }
    await inGroups(writes);
  }
}
