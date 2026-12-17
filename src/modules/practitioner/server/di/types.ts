import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { GetMe, GetMyVisit, ListMyVisits } from "../application/visits";
import type { VisitsService } from "../domain/visits.service";

/** Every key the module's container knows, and its type. */
export interface PractitionerRegistry {
  GraphQLClient: GraphQLClient;
  VisitsService: VisitsService;
  GetMe: GetMe;
  ListMyVisits: ListMyVisits;
  GetMyVisit: GetMyVisit;
}
