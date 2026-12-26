import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";
import type { ChargeItemDefinitionsService } from "../../domain/charge-item-definitions.service";

/** Fetches one charge item definition by id for editing. */
export const getChargeItemDefinitionUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, id: string): Promise<ChargeItemDefinition> =>
    service.get(actor, id);

export type GetChargeItemDefinition = ReturnType<typeof getChargeItemDefinitionUseCase>;

