import { unstable_rethrow } from "next/navigation";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError, ValidationError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { readStays, viewStay } from "@/modules/shared/server/encounters/inpatient";
import { observationJson } from "@/modules/shared/server/vitals/vitals.mapping";
import { createObservation, updateObservation } from "@/modules/shared/server/vitals/vitals.documents";
import { WRITE, findPerformer, inGroups, instant, newSetId } from "@/modules/shared/server/vitals/write-helpers";
import { chartDayOf, chartDayWindow, type SaveRoundInput, type StayChart, type StayHeader, type WardStay, type RoundValues } from "../../../entities/stay-chart";
import type { StayChartService } from "../../domain/stay-chart.service";
import { PAGE, searchRecentRounds, searchStayObservations } from "./stay-chart.documents";
import { isRoundObservation, keyOf, newObservation, readValues, roundIdOf, roundsOf, valueBody, wantedOf, withEditor } from "./stay-chart.mapping";

/** Pages read at most: a chart day has a few dozen Observations, so this is only a ceiling. */
const PAGES_MAX = 6;
/** The ward list looks this far back for the last round of each stay. */
const LAST_ROUND_WINDOW_MS = 24 * 60 * 60 * 1000;

export class StayChartGraphqlService implements StayChartService {
  constructor(private readonly gateway: GraphQLClient) {}

  async ward(actor: Actor): Promise<WardStay[]> {
    const stays = await readStays(this.gateway, actor, [{ name: "status", value: "in-progress" }]);
    const last = await this.lastRounds(actor, stays.map((stay) => stay.id));
    return stays.map((stay) => ({
      id: stay.id,
      patient: stay.patient,
      place: stay.place?.name ?? "",
      since: stay.start,
      reason: stay.reason,
      doctor: stay.requestedBy,
      lastRoundAt: last === null ? null : (last.get(stay.id) ?? ""),
    }));
  }

  /** When each stay was last written to, or null when that could not be read (only a nicety: it must never break the list). */
  private async lastRounds(actor: Actor, stayIds: string[]): Promise<Map<string, string> | null> {
    if (stayIds.length === 0) return new Map();
    try {
      const from = new Date(Date.now() - LAST_ROUND_WINDOW_MS).toISOString();
      const last = new Map<string, string>();
      for (let page = 0; page < PAGES_MAX; page++) {
        const found = (await this.gateway.execute(searchRecentRounds(stayIds, from, page * PAGE), actor)).searchFhirObservations.observations;
        for (const observation of found) {
          if (!isRoundObservation(observation)) continue;
          const stayId = observation.encounter?.reference?.replace("Encounter/", "") ?? "";
          const at = observation.effectiveDateTime ?? "";
          if (stayId && at > (last.get(stayId) ?? "")) last.set(stayId, at);
        }
        if (found.length < PAGE) break;
      }
      return last;
    } catch (error) {
      unstable_rethrow(error);
      return null;
    }
  }

  async header(actor: Actor, stayId: string): Promise<StayHeader | null> {
    const found = await viewStay(this.gateway, actor, stayId);
    if (!found) return null;
    const { entity } = found;
    return { id: entity.id, status: entity.status, patient: entity.patient, place: entity.place?.name ?? "", since: entity.start, end: entity.end, reason: entity.reason, doctor: entity.requestedBy };
  }

  private async observationsOf(actor: Actor, stayId: string, day: string) {
    const { from, to } = chartDayWindow(day);
    const all = [];
    for (let page = 0; page < PAGES_MAX; page++) {
      const found = (await this.gateway.execute(searchStayObservations(stayId, from, to, page * PAGE), actor)).searchFhirObservations.observations;
      all.push(...found);
      if (found.length < PAGE) break;
    }
    return all;
  }

  async chart(actor: Actor, stayId: string, day: string): Promise<StayChart> {
    const stay = await this.header(actor, stayId);
    if (!stay) throw new NotFoundError("No such stay");
    const rounds = roundsOf((await this.observationsOf(actor, stayId, day)).filter(isRoundObservation));
    const weight = rounds.map((round) => round.values.weight).find((value) => value !== "") ?? "";
    return { stayId, day, rounds, locked: stay.status !== "in-progress", weight };
  }

  async view(actor: Actor, stayId: string, roundId: string, day: string) {
    const mine = (await this.observationsOf(actor, stayId, day)).filter((observation) => isRoundObservation(observation) && roundIdOf(observation) === roundId);
    const [round] = roundsOf(mine);
    if (!round) throw new NotFoundError("No such round");
    return { round, observations: mine.map(observationJson) };
  }

  async save(actor: Actor, input: SaveRoundInput, takenAt: string | null): Promise<void> {
    const values = input as unknown as RoundValues;
    const wanted = wantedOf(values);
    // First, before anything is written: an account that is not linked to a practitioner stops here.
    const performer = await findPerformer(this.gateway, actor);
    const stay = await this.header(actor, input.stayId);
    if (!stay) throw new NotFoundError("No such stay");
    if (stay.status !== "in-progress") throw new ConflictError("The stay is not in progress: nothing can be recorded for it");
    const now = instant();

    if (input.roundId === "") {
      if (Object.keys(wanted).length === 0) throw new ValidationError("Enter at least one measurement or note");
      const roundId = newSetId();
      await inGroups(
        Object.entries(wanted).map(([key, group]) => () =>
          this.gateway.execute(createObservation(newObservation({ key, group, roundId, stayId: stay.id, patientId: stay.patient.id, takenAt: takenAt ?? now, performer })), actor, WRITE),
        ),
      );
      return;
    }

    // Changing a round: it is found in the chart day it was written in (`day`), then each measurement is added, changed or withdrawn.
    const day = input.day || chartDayOf(takenAt ?? now);
    const mine = (await this.observationsOf(actor, stay.id, day)).filter((observation) => isRoundObservation(observation) && roundIdOf(observation) === input.roundId);
    if (mine.length === 0) throw new NotFoundError("No such round");
    const oldTime = mine.map((observation) => observation.effectiveDateTime ?? "").sort()[0] || now;
    const moved = takenAt !== null && takenAt.slice(0, 16) !== oldTime.slice(0, 16);
    const when = moved ? takenAt : oldTime;
    const have = new Map(mine.map((observation) => [keyOf(observation), observation]));
    const writes: (() => Promise<unknown>)[] = [];
    for (const [key, group] of Object.entries(wanted)) {
      const current = have.get(key);
      if (!current) {
        writes.push(() => this.gateway.execute(createObservation(newObservation({ key, group, roundId: input.roundId, stayId: stay.id, patientId: stay.patient.id, takenAt: when, performer })), actor, WRITE));
        continue;
      }
      const before = readValues(current);
      const same = Object.entries(before).every(([name, value]) => values[name as keyof RoundValues] === value) && Object.keys(before).length > 0;
      const patch: Record<string, unknown> = same ? {} : valueBody(key, group);
      if (moved) patch.effectiveDateTime = when;
      if (Object.keys(patch).length > 0) {
        // Whoever changes a measurement is added to its performers; the one who took it stays.
        const performers = withEditor(current, performer);
        if (performers) patch.performer = performers;
        writes.push(() => this.gateway.execute(updateObservation(current.id, patch), actor, WRITE));
      }
    }
    for (const [key, current] of have) {
      // Cleared: kept on record, marked as a mistake.
      if (key && !(key in wanted)) {
        const performers = withEditor(current, performer);
        writes.push(() => this.gateway.execute(updateObservation(current.id, { status: "entered-in-error", ...(performers ? { performer: performers } : {}) }), actor, WRITE));
      }
    }
    await inGroups(writes);
  }
}

