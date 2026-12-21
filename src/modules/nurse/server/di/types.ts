import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { GetMe, GetVisit, ListTodaysVisits } from "../application/visits";
import type { GetVitals, SaveVitals, ViewReading } from "../application/vitals";
import type { GetLastLifestyle, GetLifestyle, SaveLifestyle, ViewEntry } from "../application/lifestyle";
import type { LifestyleService } from "../domain/lifestyle.service";
import type { VisitsService } from "../domain/visits.service";
import type { VitalsService } from "../domain/vitals.service";

/** Every key the module's container knows, and its type. */
export interface NurseRegistry {
  GraphQLClient: GraphQLClient;
  VisitsService: VisitsService;
  ListTodaysVisits: ListTodaysVisits;
  GetVisit: GetVisit;
  GetMe: GetMe;
  VitalsService: VitalsService;
  GetVitals: GetVitals;
  SaveVitals: SaveVitals;
  ViewReading: ViewReading;
  LifestyleService: LifestyleService;
  GetLifestyle: GetLifestyle;
  GetLastLifestyle: GetLastLifestyle;
  SaveLifestyle: SaveLifestyle;
  ViewEntry: ViewEntry;
}
