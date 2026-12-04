import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Schedule, TScheduleForm } from "../../../entities/schedule";
import type { SchedulesService, ScheduleSortField } from "../../domain/schedules.service";
import { createSchedule, deleteSchedule, getSchedule, searchSchedules, updateSchedule } from "./schedule.documents";
import { FIELD_MAP, searchParams, sortParam, toSchedule, toFhirInput, toFhirPatch } from "./schedule.mapper";

/** Schedules from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class SchedulesGraphqlService implements SchedulesService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<ScheduleSortField>): Promise<Page<Schedule>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(
      searchSchedules({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: sortParam(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirSchedules;
    return { items: result.schedules.map(toSchedule), total: result.total ?? result.schedules.length };
  }

  async get(actor: Actor, id: string): Promise<Schedule> {
    const data = await this.gateway.execute(getSchedule(id), actor);
    if (!data.getFhirSchedule) throw new NotFoundError();
    return toSchedule(data.getFhirSchedule);
  }

  async create(actor: Actor, command: TScheduleForm): Promise<Schedule> {
    const data = await this.gateway.execute(createSchedule(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toSchedule(data.createFhirSchedule);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Schedule> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createSchedule(resource), actor);
    return toSchedule(data.createFhirSchedule);
  }

  async update(actor: Actor, id: string, command: TScheduleForm): Promise<Schedule> {
    const data = await this.gateway.execute(updateSchedule(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toSchedule(data.updateFhirSchedule);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteSchedule(id), actor);
  }
}
