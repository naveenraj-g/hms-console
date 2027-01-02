import "server-only";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { observationJson } from "@/modules/shared/server/vitals/vitals.mapping";
import { chartDayWindow, type StayChart } from "@/modules/shared/entities/stay-chart";
import { PAGE, searchStayObservations } from "./stay-chart.documents";
import { isRoundObservation, roundIdOf, roundsOf } from "./stay-chart.mapping";

/**
 * Reading an inpatient stay's nursing rounds (Observations) from the gateway. Shared because two modules read them: the nurse
 * writes and reads the chart, the doctor only reads it. Both use their own token, so the gateway's `observation:read` decides.
 */

/** Pages read at most: a chart day has a few dozen Observations, so this is only a ceiling. */
const PAGES_MAX = 6;

/** Every Observation of the stay that lies in the chart day (7 AM to 7 AM), some of which may not be the nurse's rounds. */
export async function readStayObservations(gateway: GraphQLClient, actor: Actor, stayId: string, day: string) {
  const { from, to } = chartDayWindow(day);
  const all = [];
  for (let page = 0; page < PAGES_MAX; page++) {
    const found = (await gateway.execute(searchStayObservations(stayId, from, to, page * PAGE), actor)).searchFhirObservations.observations;
    all.push(...found);
    if (found.length < PAGE) break;
  }
  return all;
}

/** The rounds of one chart day. `locked` is true when the stay is over (nothing can be changed any more). */
export async function readStayChart(gateway: GraphQLClient, actor: Actor, stay: { id: string; status: string }, day: string): Promise<StayChart> {
  const rounds = roundsOf((await readStayObservations(gateway, actor, stay.id, day)).filter(isRoundObservation));
  const weight = rounds.map((round) => round.values.weight).find((value) => value !== "") ?? "";
  return { stayId: stay.id, day, rounds, locked: stay.status !== "in-progress", weight };
}

/** One round with the FHIR Observations it is made of (the quick view); NOT_FOUND when the chart day has no such round. */
export async function readStayRound(gateway: GraphQLClient, actor: Actor, stayId: string, roundId: string, day: string) {
  const mine = (await readStayObservations(gateway, actor, stayId, day)).filter((observation) => isRoundObservation(observation) && roundIdOf(observation) === roundId);
  const [round] = roundsOf(mine);
  if (!round) throw new NotFoundError("No such round");
  return { round, observations: mine.map(observationJson) };
}
