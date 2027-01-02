import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MarChart } from "@/modules/shared/entities/mar";
import type { StayChart } from "@/modules/shared/entities/stay-chart";
import { viewStay } from "@/modules/shared/server/encounters/inpatient";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { readMarChart } from "@/modules/shared/server/mar/mar.reader";
import { readStayChart, readStayRound } from "@/modules/shared/server/stay-chart/stay-chart.reader";
import type { StayNursingService } from "../../domain/nursing.service";

/** Reads the nurses' records of an inpatient stay through the gateway with the doctor's own token (the reading code is shared with the nurse). */
export class StayNursingGraphqlService implements StayNursingService {
  constructor(private readonly gateway: GraphQLClient) {}

  /** The stay (an inpatient Encounter), or NOT_FOUND: its status says whether the chart is closed, its patient finds the pharmacy's records. */
  private async stay(actor: Actor, stayId: string) {
    const found = await viewStay(this.gateway, actor, stayId);
    if (!found) throw new NotFoundError("No such stay");
    return found.entity;
  }

  async chart(actor: Actor, stayId: string, day: string): Promise<StayChart> {
    return readStayChart(this.gateway, actor, await this.stay(actor, stayId), day);
  }

  view(actor: Actor, stayId: string, roundId: string, day: string) {
    return readStayRound(this.gateway, actor, stayId, roundId, day);
  }

  async medicines(actor: Actor, stayId: string, day: string): Promise<MarChart> {
    const stay = await this.stay(actor, stayId);
    return readMarChart(this.gateway, actor, { id: stay.id, status: stay.status, patientId: stay.patient.id }, day);
  }
}
