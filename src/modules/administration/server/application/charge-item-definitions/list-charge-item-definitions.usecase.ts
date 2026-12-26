import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";
import type {
  ChargeItemDefinitionsService,
  ListChargeItemDefinitionsQuery,
} from "../../domain/charge-item-definitions.service";
import type { Page } from "../../domain/organizations.service";

/** Lists charge item definitions (one page, matching the query). */
export const listChargeItemDefinitionsUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, query: ListChargeItemDefinitionsQuery): Promise<Page<ChargeItemDefinition>> =>
    service.list(actor, query);

export type ListChargeItemDefinitions = ReturnType<typeof listChargeItemDefinitionsUseCase>;

