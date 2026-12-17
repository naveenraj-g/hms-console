import type { Actor } from "@/modules/shared/entities/auth/actor";
import { humanName } from "@/modules/shared/server/fhir/fhir-json";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Visit } from "../../../entities/chart";
import type { Doctor, VisitsService } from "../../domain/visits.service";
import { findMyPractitioner, searchDoctorVisit, searchDoctorVisits } from "./visit.documents";
import { VISIT_STATUS_OF, toVisits } from "./visit.mapper";

const STATUSES = Object.keys(VISIT_STATUS_OF).join(",");

/** The doctor's outpatient data from the gateway over GraphQL. */
export class VisitsGraphqlService implements VisitsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async findMe(actor: Actor): Promise<Doctor | null> {
    const data = await this.gateway.execute(findMyPractitioner(), actor);
    const found = data.searchMyFhirPractitioners.practitioners[0];
    return found ? { id: found.id, name: humanName(found.name) || found.id } : null;
  }

  async listVisits(actor: Actor, practitionerId: string, since: string): Promise<Visit[]> {
    const mine = [
      { name: "practitioner", value: `Practitioner/${practitionerId}` },
      { name: "status", value: STATUSES },
    ];
    const data = await this.gateway.execute(
      searchDoctorVisits([...mine, { name: "date", value: `ge${since}` }], [...mine, { name: "date", value: `lt${since}` }]),
      actor,
    );
    const now = new Date();
    return [...toVisits(data.coming, now), ...toVisits(data.past, now)];
  }

  async findVisit(actor: Actor, practitionerId: string, id: string): Promise<Visit | null> {
    const data = await this.gateway.execute(
      searchDoctorVisit([
        { name: "_id", value: id },
        { name: "practitioner", value: `Practitioner/${practitionerId}` },
      ]),
      actor,
    );
    return toVisits(data.searchFhirAppointments, new Date())[0] ?? null;
  }
}
