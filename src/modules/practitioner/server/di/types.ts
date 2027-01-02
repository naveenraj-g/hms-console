import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { GetMe, GetMyVisit, ListMyVisits } from "../application/visits";
import type { AcceptNote, AddItem, AnalyzeNote, GetConversation, GetNote, GetStayNote, SaveDraft, StartNote, UpdateItem } from "../application/notes";
import type { GetVisitVitals, ViewVisitReading } from "../application/vitals";
import type { GetVisitLifestyle, ViewVisitEntry } from "../application/lifestyle";
import type { GetMyStay, GetOpenAdmission, ListMyStays, RequestAdmission } from "../application/admissions";
import type { GetStayMedicines, GetStayNursing, ViewStayRound } from "../application/nursing";
import type { AdmissionsService } from "../domain/admissions.service";
import type { StayNursingService } from "../domain/nursing.service";
import type { VisitLifestyleService } from "../domain/lifestyle.service";
import type { VisitEncountersService } from "../domain/encounters.service";
import type { NotesService } from "../domain/notes.service";
import type { VisitVitalsService } from "../domain/vitals.service";
import type { VisitsService } from "../domain/visits.service";

/** Every key the module's container knows, and its type. */
export interface PractitionerRegistry {
  GraphQLClient: GraphQLClient;
  VisitsService: VisitsService;
  GetMe: GetMe;
  ListMyVisits: ListMyVisits;
  GetMyVisit: GetMyVisit;
  NotesService: NotesService;
  VisitEncountersService: VisitEncountersService;
  GetNote: GetNote;
  GetStayNote: GetStayNote;
  GetConversation: GetConversation;
  StartNote: StartNote;
  SaveDraft: SaveDraft;
  AddItem: AddItem;
  UpdateItem: UpdateItem;
  AnalyzeNote: AnalyzeNote;
  AcceptNote: AcceptNote;
  VisitVitalsService: VisitVitalsService;
  GetVisitVitals: GetVisitVitals;
  ViewVisitReading: ViewVisitReading;
  VisitLifestyleService: VisitLifestyleService;
  GetVisitLifestyle: GetVisitLifestyle;
  ViewVisitEntry: ViewVisitEntry;
  AdmissionsService: AdmissionsService;
  StayNursingService: StayNursingService;
  GetStayNursing: GetStayNursing;
  ViewStayRound: ViewStayRound;
  GetStayMedicines: GetStayMedicines;
  RequestAdmission: RequestAdmission;
  GetOpenAdmission: GetOpenAdmission;
  ListMyStays: ListMyStays;
  GetMyStay: GetMyStay;
}
