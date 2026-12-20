import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { NURSE_VISIT_STATUSES, type NurseVisit } from "../../../entities/visit";
import type { VisitsService } from "../../domain/visits.service";
import { findMyPractitionerId } from "@/modules/shared/server/vitals/vitals.documents";
import { searchClinicVisit, searchClinicVisits } from "./visit.documents";
import { toVisits } from "./visit.mapper";

const STATUSES = NURSE_VISIT_STATUSES.join(",");

/** The clinic's appointments from the gateway over GraphQL (every doctor's: the nurse works for the clinic). */
export class VisitsGraphqlService implements VisitsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async listSince(actor: Actor, since: string): Promise<NurseVisit[]> {
    const data = await this.gateway.execute(
      searchClinicVisits([
        { name: "status", value: STATUSES },
        { name: "date", value: `ge${since}` },
      ]),
      actor,
    );
    return toVisits(data.searchFhirAppointments, new Date());
  }

  async me(actor: Actor): Promise<{ id: string } | null> {
    const data = await this.gateway.execute(findMyPractitionerId(), actor);
    const mine = data.searchMyFhirPractitioners.practitioners[0];
    return mine ? { id: mine.id } : null;
  }

  async find(actor: Actor, id: string): Promise<NurseVisit | null> {
    const data = await this.gateway.execute(searchClinicVisit([{ name: "_id", value: id }]), actor);
    return toVisits(data.searchFhirAppointments, new Date())[0] ?? null;
  }
}
