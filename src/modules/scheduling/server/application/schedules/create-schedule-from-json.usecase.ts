import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Schedule } from "../../../entities/schedule";
import type { SchedulesService } from "../../domain/schedules.service";

/**
 * Creates a Schedule from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createScheduleFromJsonUseCase =
  (service: SchedulesService) =>
  (actor: Actor, json: string): Promise<Schedule> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Schedule"));

export type CreateScheduleFromJson = ReturnType<typeof createScheduleFromJsonUseCase>;
