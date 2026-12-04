import type { FhirJsonCreatable, ResourceService } from "@/modules/shared/server/fhir/resource-service";
import type { Schedule, TScheduleForm } from "../../entities/schedule";

export type ScheduleSortField = "lastUpdated";

/** What the application needs from Schedule data (the "port"); the tenant comes from the actor's token. */
export type SchedulesService = ResourceService<Schedule, TScheduleForm, ScheduleSortField> & FhirJsonCreatable<Schedule>;
