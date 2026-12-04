import "server-only";

import { createContainer } from "@evyweb/ioctopus";
import { graphQLClient, type GraphQLClient } from "@/modules/shared/server/graphql";
import { listSchedulesUseCase, type ListSchedules } from "../application/schedules/list-schedules.usecase";
import { getScheduleUseCase, type GetSchedule } from "../application/schedules/get-schedule.usecase";
import { createScheduleUseCase, type CreateSchedule } from "../application/schedules/create-schedule.usecase";
import { updateScheduleUseCase, type UpdateSchedule } from "../application/schedules/update-schedule.usecase";
import { deleteScheduleUseCase, type DeleteSchedule } from "../application/schedules/delete-schedule.usecase";
import type { SchedulesService } from "../domain/schedules.service";
import { SchedulesGraphqlService } from "../infrastructure/schedules/schedules.graphql.service";
import { listSlotsUseCase, type ListSlots } from "../application/slots/list-slots.usecase";
import { getSlotUseCase, type GetSlot } from "../application/slots/get-slot.usecase";
import { createSlotUseCase, type CreateSlot } from "../application/slots/create-slot.usecase";
import { updateSlotUseCase, type UpdateSlot } from "../application/slots/update-slot.usecase";
import { deleteSlotUseCase, type DeleteSlot } from "../application/slots/delete-slot.usecase";
import type { SlotsService } from "../domain/slots.service";
import { SlotsGraphqlService } from "../infrastructure/slots/slots.graphql.service";

/**
 * Everything this module can resolve, by name. Typed: a wrong name or a wrong dependency is a compile
 * error. The container is per module (not one global file listing every resource), so a module can be
 * worked on, tested or moved on its own. Nothing here is per request: services and use cases are
 * stateless, and the actor (token, request id) is passed to each call.
 */
interface SchedulingRegistry {
  GraphQLClient: GraphQLClient;
  ListSchedules: ListSchedules;
  GetSchedule: GetSchedule;
  CreateSchedule: CreateSchedule;
  UpdateSchedule: UpdateSchedule;
  DeleteSchedule: DeleteSchedule;
  SchedulesService: SchedulesService;
  ListSlots: ListSlots;
  GetSlot: GetSlot;
  CreateSlot: CreateSlot;
  UpdateSlot: UpdateSlot;
  DeleteSlot: DeleteSlot;
  SlotsService: SlotsService;
}

const container = createContainer<SchedulingRegistry>();

// Infrastructure: the shared gateway client, and the services built on it.
container.bind("GraphQLClient").toValue(graphQLClient);

// Each resource: its service (on the gateway client), then its use cases (each receives the service it needs).
container.bind("SlotsService").toClass(SlotsGraphqlService, ["GraphQLClient"]);
container.bind("SchedulesService").toClass(SchedulesGraphqlService, ["GraphQLClient"]);
container.bind("ListSchedules").toHigherOrderFunction(listSchedulesUseCase, ["SchedulesService"]);
container.bind("GetSchedule").toHigherOrderFunction(getScheduleUseCase, ["SchedulesService"]);
container.bind("CreateSchedule").toHigherOrderFunction(createScheduleUseCase, ["SchedulesService"]);
container.bind("UpdateSchedule").toHigherOrderFunction(updateScheduleUseCase, ["SchedulesService"]);
container.bind("DeleteSchedule").toHigherOrderFunction(deleteScheduleUseCase, ["SchedulesService"]);
container.bind("ListSlots").toHigherOrderFunction(listSlotsUseCase, ["SlotsService"]);
container.bind("GetSlot").toHigherOrderFunction(getSlotUseCase, ["SlotsService"]);
container.bind("CreateSlot").toHigherOrderFunction(createSlotUseCase, ["SlotsService"]);
container.bind("UpdateSlot").toHigherOrderFunction(updateSlotUseCase, ["SlotsService"]);
container.bind("DeleteSlot").toHigherOrderFunction(deleteSlotUseCase, ["SlotsService"]);

/**
 * Resolve a dependency of this module: `scheduling("ListSchedules")`. The signature is the typed
 * part (key in, matching type out); the cast is only because the library's own generic `get` cannot be
 * forwarded through a generic wrapper.
 */
export const scheduling = <K extends keyof SchedulingRegistry>(key: K): SchedulingRegistry[K] =>
  (container as unknown as { get<T>(key: string): T }).get<SchedulingRegistry[K]>(key);
