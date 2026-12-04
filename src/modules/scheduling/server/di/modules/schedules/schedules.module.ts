import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listSchedulesUseCase,
  getScheduleUseCase,
  createScheduleUseCase,
  createScheduleFromJsonUseCase,
  updateScheduleUseCase,
  deleteScheduleUseCase,
} from "../../../application/schedules";
import { SchedulesGraphqlService } from "../../../infrastructure/schedules";
import type { SchedulingRegistry } from "../../types";

/** Schedules: the service (built on the gateway client), then each use case with the service it needs. */
export function registerSchedulesModule(container: TypedContainer<SchedulingRegistry>) {
  container.bind("SchedulesService").toClass(SchedulesGraphqlService, ["GraphQLClient"]);
  container.bind("ListSchedules").toHigherOrderFunction(listSchedulesUseCase, ["SchedulesService"]);
  container.bind("GetSchedule").toHigherOrderFunction(getScheduleUseCase, ["SchedulesService"]);
  container.bind("CreateSchedule").toHigherOrderFunction(createScheduleUseCase, ["SchedulesService"]);
  container.bind("CreateScheduleFromJson").toHigherOrderFunction(createScheduleFromJsonUseCase, ["SchedulesService"]);
  container.bind("UpdateSchedule").toHigherOrderFunction(updateScheduleUseCase, ["SchedulesService"]);
  container.bind("DeleteSchedule").toHigherOrderFunction(deleteScheduleUseCase, ["SchedulesService"]);
}
