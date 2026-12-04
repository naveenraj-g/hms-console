import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listSlotsUseCase,
  getSlotUseCase,
  createSlotUseCase,
  createSlotFromJsonUseCase,
  updateSlotUseCase,
  deleteSlotUseCase,
} from "../../../application/slots";
import { SlotsGraphqlService } from "../../../infrastructure/slots";
import type { SchedulingRegistry } from "../../types";

/** Slots: the service (built on the gateway client), then each use case with the service it needs. */
export function registerSlotsModule(container: TypedContainer<SchedulingRegistry>) {
  container.bind("SlotsService").toClass(SlotsGraphqlService, ["GraphQLClient"]);
  container.bind("ListSlots").toHigherOrderFunction(listSlotsUseCase, ["SlotsService"]);
  container.bind("GetSlot").toHigherOrderFunction(getSlotUseCase, ["SlotsService"]);
  container.bind("CreateSlot").toHigherOrderFunction(createSlotUseCase, ["SlotsService"]);
  container.bind("CreateSlotFromJson").toHigherOrderFunction(createSlotFromJsonUseCase, ["SlotsService"]);
  container.bind("UpdateSlot").toHigherOrderFunction(updateSlotUseCase, ["SlotsService"]);
  container.bind("DeleteSlot").toHigherOrderFunction(deleteSlotUseCase, ["SlotsService"]);
}
