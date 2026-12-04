import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type {
  ListSchedules,
  GetSchedule,
  CreateSchedule,
  CreateScheduleFromJson,
  UpdateSchedule,
  DeleteSchedule,
} from "../application/schedules";
import type { SchedulesService } from "../domain/schedules.service";
import type { ListSlots, GetSlot, CreateSlot, CreateSlotFromJson, UpdateSlot, DeleteSlot } from "../application/slots";
import type { SlotsService } from "../domain/slots.service";

/**
 * Everything this module can resolve, by name. Typed: a wrong name or a wrong dependency is a compile
 * error. Nothing here is per request: services and use cases are stateless, and the actor (token, request
 * id) is passed to each call.
 */
export interface SchedulingRegistry {
  GraphQLClient: GraphQLClient;
  // Schedules
  SchedulesService: SchedulesService;
  ListSchedules: ListSchedules;
  GetSchedule: GetSchedule;
  CreateSchedule: CreateSchedule;
  CreateScheduleFromJson: CreateScheduleFromJson;
  UpdateSchedule: UpdateSchedule;
  DeleteSchedule: DeleteSchedule;
  // Slots
  SlotsService: SlotsService;
  ListSlots: ListSlots;
  GetSlot: GetSlot;
  CreateSlot: CreateSlot;
  CreateSlotFromJson: CreateSlotFromJson;
  UpdateSlot: UpdateSlot;
  DeleteSlot: DeleteSlot;
}
