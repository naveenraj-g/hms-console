import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ChargeItemDefinitionsService } from "../../domain/charge-item-definitions.service";

/** Deletes a charge item definition by id. */
export const deleteChargeItemDefinitionUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.delete(actor, id);

export type DeleteChargeItemDefinition = ReturnType<typeof deleteChargeItemDefinitionUseCase>;

